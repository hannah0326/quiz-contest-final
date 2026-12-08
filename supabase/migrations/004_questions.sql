-- 작성: 2026-12-09 06:00 KST
-- 과제 6: 문항 초안 저장·승인·승인 취소·삭제, 승인 조건 검사, 시작 뒤 문항 잠금
-- 함께 고침: 과제 5에서 찾은 허점(커밋 91aae13). 승인한 문항이 있으면 자료 내용 변경·삭제를 막음
-- 함수 공통 규칙: security definer, search_path 고정, public·anon 실행 권한 회수, authenticated만 실행

-- 내부 도우미: 문항이 승인 조건을 어기면 첫 까닭을, 지키면 null을 돌려줌(직접 부를 수 없음)
create or replace function public.qz_question_problem(p_id uuid)
returns text
language plpgsql
set search_path = public
as $$
declare
  q        qz_questions%rowtype;
  v_source text;
  v_trimmed text[];
begin
  select * into q from qz_questions where id = p_id;
  if not found then
    return '문항이 없음';
  end if;

  select source_text into v_source from qz_contest_sources where contest_id = q.contest_id;
  if btrim(coalesce(v_source, '')) = '' then
    return '대회의 자료가 없음. 먼저 자료를 저장해야 함';
  end if;

  -- 최상급 표현: 본문과 선택지 4개
  if (q.body || ' ' || array_to_string(q.choices, ' ')) ~ '(가장|최초|최고|제일|최대|최소)'
     and btrim(coalesce(q.criterion, '')) = '' then
    return '최상급 표현이 있는 문항은 판단 기준을 채워야 함';
  end if;

  if btrim(coalesce(q.evidence, '')) = '' then
    return '근거 문장을 채워야 함';
  end if;
  if position(regexp_replace(btrim(q.evidence), '\s+', ' ', 'g')
              in regexp_replace(btrim(v_source), '\s+', ' ', 'g')) = 0 then
    return '근거 문장이 대회의 자료에 없음';
  end if;

  if btrim(coalesce(q.evidence_source, '')) = '' then
    return '근거의 출처를 채워야 함';
  end if;

  select array_agg(btrim(c)) into v_trimmed from unnest(q.choices) as c;
  if exists (select 1 from unnest(v_trimmed) as c where c = '') then
    return '빈 선택지가 있음';
  end if;
  if (select count(distinct c) from unnest(v_trimmed) as c) < 4 then
    return '선택지 4개가 서로 달라야 함';
  end if;

  return null;
end;
$$;

revoke execute on function public.qz_question_problem(uuid) from public, anon, authenticated;

-- 내부 도우미: 문항의 대회가 내 대회이고 시작 전인지 검사하고 그 대회 id를 돌려줌(직접 부를 수 없음)
create or replace function public.qz_assert_my_future_question(p_id uuid)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_contest_id uuid;
begin
  if auth.uid() is null then
    raise exception '막힘: 로그인이 필요함';
  end if;
  select contest_id into v_contest_id from qz_questions where id = p_id;
  if v_contest_id is null then
    raise exception '막힘: 문항이 없음';
  end if;
  perform qz_assert_my_future_contest(v_contest_id);
  return v_contest_id;
end;
$$;

revoke execute on function public.qz_assert_my_future_question(uuid) from public, anon, authenticated;

create or replace function public.qz_save_question(
  p_contest_id uuid, p_body text, p_choices text[], p_correct int,
  p_criterion text, p_evidence text, p_evidence_source text, p_origin text default 'manual')
returns uuid
language plpgsql
security definer
set search_path = public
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
  if p_choices is null or cardinality(p_choices) <> 4 then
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

revoke execute on function public.qz_save_question(uuid, text, text[], int, text, text, text, text) from public, anon;
grant execute on function public.qz_save_question(uuid, text, text[], int, text, text, text, text) to authenticated;

-- 화면에서 승인 전에 까닭을 미리 보여 줄 수 있음. 통과하면 null
create or replace function public.qz_check_question(p_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  perform qz_assert_my_future_question(p_id);
  return qz_question_problem(p_id);
end;
$$;

revoke execute on function public.qz_check_question(uuid) from public, anon;
grant execute on function public.qz_check_question(uuid) to authenticated;

create or replace function public.qz_approve_question(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_problem text;
begin
  perform qz_assert_my_future_question(p_id);
  if (select approved from qz_questions where id = p_id) then
    raise exception '막힘: 이미 승인한 문항임';
  end if;
  v_problem := qz_question_problem(p_id);
  if v_problem is not null then
    raise exception '막힘: %', v_problem;
  end if;
  update qz_questions set approved = true where id = p_id;
end;
$$;

revoke execute on function public.qz_approve_question(uuid) from public, anon;
grant execute on function public.qz_approve_question(uuid) to authenticated;

create or replace function public.qz_unapprove_question(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform qz_assert_my_future_question(p_id);
  if not (select approved from qz_questions where id = p_id) then
    raise exception '막힘: 승인하지 않은 문항임';
  end if;
  update qz_questions set approved = false where id = p_id;
end;
$$;

revoke execute on function public.qz_unapprove_question(uuid) from public, anon;
grant execute on function public.qz_unapprove_question(uuid) to authenticated;

create or replace function public.qz_delete_question(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform qz_assert_my_future_question(p_id);
  delete from qz_questions where id = p_id;
end;
$$;

revoke execute on function public.qz_delete_question(uuid) from public, anon;
grant execute on function public.qz_delete_question(uuid) to authenticated;

-- 시작한 대회의 문항은 어떤 경로로도 넣거나 고치거나 지울 수 없음(관리자 권한 포함)
create or replace function public.qz_questions_lock()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op in ('UPDATE', 'DELETE')
     and exists (select 1 from qz_contests where id = old.contest_id and starts_at <= now()) then
    raise exception '막힘: 시작한 대회의 문항은 고칠 수 없음';
  end if;
  if tg_op in ('INSERT', 'UPDATE')
     and exists (select 1 from qz_contests where id = new.contest_id and starts_at <= now()) then
    raise exception '막힘: 시작한 대회에는 문항을 넣을 수 없음';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke execute on function public.qz_questions_lock() from public, anon, authenticated;

create trigger qz_questions_lock
  before insert or update or delete on public.qz_questions
  for each row execute function public.qz_questions_lock();

-- 자료 잠금 보강(과제 5 허점 고침): 시작한 대회에 더해, 승인한 문항이 있으면 자료 내용 변경·삭제를 막음
create or replace function public.qz_sources_lock()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_contest_id uuid := case when tg_op = 'DELETE' then old.contest_id else new.contest_id end;
begin
  if exists (select 1 from qz_contests where id = v_contest_id and starts_at <= now()) then
    raise exception '막힘: 시작한 대회의 자료는 고칠 수 없음';
  end if;
  if (tg_op = 'DELETE' or (tg_op = 'UPDATE' and new.source_text is distinct from old.source_text))
     and exists (select 1 from qz_questions where contest_id = old.contest_id and approved) then
    raise exception '막힘: 승인한 문항이 있어 자료를 바꿀 수 없음. 먼저 승인을 취소해야 함';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;
