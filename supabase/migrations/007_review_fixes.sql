-- 작성: 2026-12-10 15:42 KST
-- 보안 리뷰 1(docs/review/security-review-01-migrations.md) 지적 1~4번 고침. 시험: supabase/tests/07_review_fixes.sql
-- 5·6번은 받아들이지 않음(까닭은 리뷰 파일 끝)
-- 한계: DB 소유자(postgres)는 트리거를 끄거나 지울 수 있음. 이 잠금은 관리자의 실수나 손쉬운 조작을 막는 것이고,
--       마감 뒤에는 Supabase를 고치지 않는다는 공고 3.2절 1번 규칙으로 관리함

-- 1번: 응시 잠금(005의 qz_attempts_lock을 바꿈)
--   - 제출(submitted_at이 null에서 값으로)은 서버 시각으로만, 지각 여부와 점수는 저장된 답안으로 다시 센 값과 같아야 함
--     (qz_submit_attempt는 같은 트랜잭션 안에서 답안을 넣고 같은 식으로 셈하므로 그대로 통과함)
--   - 나머지 규칙은 005와 같음
create or replace function public.qz_attempts_lock()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_late  boolean;
  v_score int;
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
  elsif new.submitted_at is null then
    if new.score is distinct from old.score or new.is_late is distinct from old.is_late then
      raise exception '막힘: 점수와 지각 여부는 제출할 때만 정함';
    end if;
  else
    if new.submitted_at <> now() then
      raise exception '막힘: 제출 시각은 서버 시각이어야 함';
    end if;
    v_late := now() > old.started_at + interval '5 minutes';
    if v_late then
      v_score := 0;
    else
      select count(*) into v_score
        from qz_responses r join qz_questions q on q.id = r.question_id
       where r.attempt_id = old.id and q.correct_choice = r.choice;
    end if;
    if new.is_late is distinct from v_late or new.score is distinct from v_score then
      raise exception '막힘: 점수와 지각 여부는 저장된 답안과 서버 시각으로 정함';
    end if;
  end if;
  if new.leave_count < old.leave_count then
    raise exception '막힘: 화면 이탈 횟수는 줄일 수 없음';
  end if;
  return new;
end;
$$;

-- 1번: 응시 넣기·지우기 잠금
--   - 넣을 때는 미제출 상태로만, 시작 시각은 서버 시각 이전이어야 함
--   - 지우기는 막음(지우고 다시 응시하면 한 대회 한 번 응시 규칙이 깨짐, 공고 2.2절 4번)
create or replace function public.qz_attempts_lock_insert_delete()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' then
    raise exception '막힘: 응시는 지울 수 없음';
  end if;
  if new.submitted_at is not null or new.score is not null or new.is_late then
    raise exception '막힘: 응시는 미제출 상태로만 시작함';
  end if;
  if new.started_at > now() then
    raise exception '막힘: 시작 시각은 서버 시각보다 늦을 수 없음';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

revoke execute on function public.qz_attempts_lock_insert_delete() from public, anon, authenticated;

create trigger qz_attempts_lock_insert_delete
  before insert or delete on public.qz_attempts
  for each row execute function public.qz_attempts_lock_insert_delete();

-- 2번: 선택지는 1차원 배열 4개
alter table public.qz_questions
  add constraint qz_questions_choices_1d check (array_ndims(choices) = 1);

-- 2번: qz_save_question(004)에 같은 검사를 더함
create or replace function public.qz_save_question(
  p_contest_id uuid, p_body text, p_choices text[], p_correct int,
  p_criterion text, p_evidence text, p_evidence_source text, p_origin text default 'manual')
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception '막힘: 로그인이 필요함';
  end if;
  perform qz_assert_my_future_contest(p_contest_id);
  if btrim(coalesce(p_body, '')) = '' then
    raise exception '막힘: 문항 본문을 입력해야 함';
  end if;
  if p_choices is null or array_ndims(p_choices) <> 1 or cardinality(p_choices) <> 4 then
    raise exception '막힘: 선택지는 4개여야 함';
  end if;
  if p_correct is null or p_correct not between 1 and 4 then
    raise exception '막힘: 정답 번호는 1~4여야 함';
  end if;
  if coalesce(p_origin, '') not in ('manual', 'ai') then
    raise exception '막힘: 문항 출처 구분은 manual이나 ai여야 함';
  end if;

  insert into qz_questions (contest_id, body, choices, correct_choice, approved, criterion, evidence, evidence_source, origin)
    values (p_contest_id, btrim(p_body), p_choices, p_correct, false, p_criterion, p_evidence, p_evidence_source, p_origin)
    returning id into v_id;
  return v_id;
end;
$$;

-- 4번: qz_submit_attempt(005)에 대소문자만 다른 같은 문항 키 검사를 더함
create or replace function public.qz_submit_attempt(p_attempt_id uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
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
  if (select count(distinct key::uuid) from jsonb_object_keys(p_answers) as key)
     <> (select count(*) from jsonb_object_keys(p_answers)) then
    raise exception '막힘: 같은 문항의 답이 두 번 들어 있음';
  end if;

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

-- 3번: 모든 qz_ 함수의 search_path에 pg_temp를 마지막에 둠(임시 테이블이 앞에서 검색되지 않게)
--      앞으로 만드는 함수도 set search_path = public, pg_temp로 씀
do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
     where p.pronamespace = 'public'::regnamespace and p.proname like 'qz\_%'
  loop
    execute format('alter function %s set search_path = public, pg_temp', f);
  end loop;
end;
$$;
