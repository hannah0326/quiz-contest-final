-- 작성: 2026-12-09 06:20 KST
-- 과제 7: 응시 시작·조회·제출·화면 이탈 기록, 응시·답안 잠금 트리거
-- 함수 공통 규칙: security definer, search_path 고정, public·anon 실행 권한 회수, authenticated만 실행
-- 시간 규칙: 제한 시간은 서버 시각으로 시작 뒤 5분. 넘기면 지각이고 0점(공고 2.2절 5번)

-- 내부 도우미: 내 응시를 잠그고 돌려줌(직접 부를 수 없음)
create or replace function public.qz_lock_my_attempt(p_attempt_id uuid)
returns public.qz_attempts
language plpgsql
set search_path = public
as $$
declare
  a qz_attempts%rowtype;
begin
  if auth.uid() is null then
    raise exception '막힘: 로그인이 필요함';
  end if;
  select * into a from qz_attempts where id = p_attempt_id for update;
  if not found or a.player_id is distinct from auth.uid() then
    raise exception '막힘: 내 응시만 볼 수 있음';
  end if;
  return a;
end;
$$;

revoke execute on function public.qz_lock_my_attempt(uuid) from public, anon, authenticated;

create or replace function public.qz_start_attempt(p_contest_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  c          qz_contests%rowtype;
  v_count    int;
  v_order    uuid[];
  v_choices  jsonb;
  v_id       uuid;
begin
  if auth.uid() is null then
    raise exception '막힘: 로그인이 필요함';
  end if;
  if not exists (select 1 from qz_profiles where user_id = auth.uid() and role = 'player') then
    raise exception '막힘: 응시자만 응시할 수 있음';
  end if;
  select * into c from qz_contests where id = p_contest_id;
  if not found then
    raise exception '막힘: 대회가 없음';
  end if;
  if now() < c.starts_at then
    raise exception '막힘: 대회가 아직 시작하지 않음';
  end if;
  if now() >= c.ends_at then
    raise exception '막힘: 대회가 끝남';
  end if;
  select count(*) into v_count from qz_questions where contest_id = p_contest_id and approved;
  if v_count not between 5 and 20 then
    raise exception '막힘: 승인한 문항이 5~20개일 때만 응시할 수 있음(지금 %개)', v_count;
  end if;
  if exists (select 1 from qz_attempts where contest_id = p_contest_id and player_id = auth.uid()) then
    raise exception '막힘: 이 대회에는 이미 응시함';
  end if;

  -- 문항 순서와 문항별 선택지 순서를 응시자마다 섞어 저장(이어 풀 때 같은 순서)
  select array_agg(q.id order by random()),
         jsonb_object_agg(q.id::text,
           (select jsonb_agg(x order by random()) from generate_series(1, 4) as x where q.id is not null))
    into v_order, v_choices
    from qz_questions q
   where q.contest_id = p_contest_id and q.approved;

  begin
    insert into qz_attempts (contest_id, player_id, started_at, question_order, choice_orders)
      values (p_contest_id, auth.uid(), now(), v_order, v_choices)
      returning id into v_id;
  exception when unique_violation then
    raise exception '막힘: 이 대회에는 이미 응시함';
  end;
  return v_id;
end;
$$;

revoke execute on function public.qz_start_attempt(uuid) from public, anon;
grant execute on function public.qz_start_attempt(uuid) to authenticated;

-- 대회 화면이 「응시 시작」과 「이어 풀기」를 고르는 데 씀
create or replace function public.qz_my_attempt(p_contest_id uuid)
returns table (attempt_id uuid, started_at timestamptz, submitted_at timestamptz, is_late boolean)
language sql
stable
security definer
set search_path = public
as $$
  select a.id, a.started_at, a.submitted_at, a.is_late
    from qz_attempts a
   where a.contest_id = p_contest_id and a.player_id = auth.uid();
$$;

revoke execute on function public.qz_my_attempt(uuid) from public, anon;
grant execute on function public.qz_my_attempt(uuid) to authenticated;

-- 응시 화면용. 정답은 넣지 않음. 제한 시간이 지나도 돌려줌
create or replace function public.qz_get_attempt(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  a qz_attempts%rowtype;
begin
  a := qz_lock_my_attempt(p_attempt_id);
  return jsonb_build_object(
    'attempt_id',   a.id,
    'started_at',   a.started_at,
    'deadline',     a.started_at + interval '5 minutes',
    'submitted_at', a.submitted_at,
    'leave_count',  a.leave_count,
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'question_id', q.id,
               'body',        q.body,
               'choices', (select jsonb_agg(jsonb_build_object('choice', o.c::int, 'text', q.choices[o.c::int]) order by o.ord)
                             from jsonb_array_elements_text(a.choice_orders -> q.id::text) with ordinality as o(c, ord)))
             order by u.ord)
        from unnest(a.question_order) with ordinality as u(qid, ord)
        join qz_questions q on q.id = u.qid), '[]'::jsonb));
end;
$$;

revoke execute on function public.qz_get_attempt(uuid) from public, anon;
grant execute on function public.qz_get_attempt(uuid) to authenticated;

-- 입력 {"<question_id>": 섞기 전 선택지 번호}. 점수는 서버가 계산. 지각이면 0점
create or replace function public.qz_submit_attempt(p_attempt_id uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  a       qz_attempts%rowtype;
  e       record;
  v_late  boolean;
  v_score int;
begin
  a := qz_lock_my_attempt(p_attempt_id);
  if a.submitted_at is not null then
    raise exception '막힘: 이미 제출한 응시임';
  end if;
  p_answers := coalesce(p_answers, '{}'::jsonb);
  if jsonb_typeof(p_answers) <> 'object' then
    raise exception '막힘: 답안 형식이 틀림';
  end if;

  for e in select key, value from jsonb_each(p_answers) loop
    if e.key !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or not (e.key::uuid = any (a.question_order)) then
      raise exception '막힘: 이 응시의 문항이 아님';
    end if;
    if jsonb_typeof(e.value) <> 'number' or e.value::text !~ '^[1-4]$' then
      raise exception '막힘: 선택지 번호는 1~4여야 함';
    end if;
  end loop;

  delete from qz_responses where attempt_id = a.id;
  insert into qz_responses (attempt_id, question_id, choice)
    select a.id, key::uuid, value::text::int from jsonb_each(p_answers);

  v_late := now() > a.started_at + interval '5 minutes';
  if v_late then
    v_score := 0;
  else
    select count(*) into v_score
      from jsonb_each(p_answers) as x
      join qz_questions q on q.id = x.key::uuid
     where q.correct_choice = x.value::text::int;
  end if;

  update qz_attempts set submitted_at = now(), is_late = v_late, score = v_score where id = a.id;
  return jsonb_build_object('status', case when v_late then '지각' else '제출' end, 'score', v_score);
end;
$$;

revoke execute on function public.qz_submit_attempt(uuid, jsonb) from public, anon;
grant execute on function public.qz_submit_attempt(uuid, jsonb) to authenticated;

-- 응시 화면을 벗어날 때 부름. 새 횟수를 돌려줌. 점수에는 영향 없음
create or replace function public.qz_record_leave(p_attempt_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  a       qz_attempts%rowtype;
  v_count int;
begin
  a := qz_lock_my_attempt(p_attempt_id);
  if a.submitted_at is not null then
    raise exception '막힘: 제출한 응시에는 기록하지 않음';
  end if;
  update qz_attempts set leave_count = leave_count + 1 where id = a.id returning leave_count into v_count;
  return v_count;
end;
$$;

revoke execute on function public.qz_record_leave(uuid) from public, anon;
grant execute on function public.qz_record_leave(uuid) to authenticated;

-- 응시 잠금: 누구도(관리자 포함) 시작 정보·순서를 못 바꾸고, 제출은 한 번만, 점수·지각은 제출하는 그 변경에서만
create or replace function public.qz_attempts_lock()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.contest_id is distinct from old.contest_id
     or new.player_id is distinct from old.player_id
     or new.started_at is distinct from old.started_at
     or new.question_order is distinct from old.question_order
     or new.choice_orders is distinct from old.choice_orders then
    raise exception '막힘: 응시의 시작 정보는 바꿀 수 없음';
  end if;
  if old.submitted_at is not null then
    if new.submitted_at is distinct from old.submitted_at
       or new.score is distinct from old.score
       or new.is_late is distinct from old.is_late
       or new.leave_count is distinct from old.leave_count then
      raise exception '막힘: 제출한 응시는 바꿀 수 없음';
    end if;
  elsif new.submitted_at is null
     and (new.score is distinct from old.score or new.is_late is distinct from old.is_late) then
    raise exception '막힘: 점수와 지각 여부는 제출할 때만 정함';
  end if;
  if new.leave_count < old.leave_count then
    raise exception '막힘: 화면 이탈 횟수는 줄일 수 없음';
  end if;
  return new;
end;
$$;

revoke execute on function public.qz_attempts_lock() from public, anon, authenticated;

create trigger qz_attempts_lock
  before update on public.qz_attempts
  for each row execute function public.qz_attempts_lock();

-- 답안 잠금: 응시를 제출한 뒤에는 답안을 넣거나 고치거나 지울 수 없음(관리자 포함)
create or replace function public.qz_responses_lock()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_attempt_id uuid := case when tg_op = 'DELETE' then old.attempt_id else new.attempt_id end;
begin
  if exists (select 1 from qz_attempts where id = v_attempt_id and submitted_at is not null)
     or (tg_op = 'UPDATE' and exists (select 1 from qz_attempts where id = old.attempt_id and submitted_at is not null)) then
    raise exception '막힘: 제출한 답안은 바꿀 수 없음';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke execute on function public.qz_responses_lock() from public, anon, authenticated;

create trigger qz_responses_lock
  before insert or update or delete on public.qz_responses
  for each row execute function public.qz_responses_lock();
