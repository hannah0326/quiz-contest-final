-- 작성: 2026-12-12 03:34 KST
-- 퀴즈 대회 앱 DB 정의(공고 2.7.2항: 마감 판의 테이블·제약·정책을 SQL로)
-- 만든 방법: Supabase MCP(execute_sql)로 지금 DB의 시스템 카탈로그(pg_attribute, pg_constraint, pg_index, pg_policies,
--   pg_get_functiondef, pg_get_triggerdef, 권한 목록)를 읽어 SQL로 내보냄. qz_로 시작하는 객체만 담음
-- 내보낸 때: 2026-12-12 03:37 KST, 객체 묶음 97개(테이블 6, 인덱스 4(제약이 만든 것 빼고), RLS 6, 함수 31, 트리거 7, 정책 6, 테이블 권한 6, 함수 권한 31)
-- 고침: 2026-12-12 23:55 KST, 마이그레이션 010 반영(함수 qz_clean 더해 32개, 함수 4개 바뀜, 글자 수 제약 2개). 2026-12-13 00:12 KST에 DB와 항목별로 대조해 180개 모두 같음(E43)
-- 접근 제한 방식: 강의 8장 방식(RLS: 읽기는 정책으로 자기 것만) + 쓰기는 테이블 권한을 막고 SECURITY DEFINER 함수로만 허용,
--   잠금 트리거가 시작한 대회·제출한 답안·역할 변경을 한 번 더 막음. 정답·자료는 출제자 본인에게만, 순위표·대회 정보는 함수로 필요한 것만 내보냄
-- 적용 순서대로 나눈 원본은 supabase/migrations/001~010에 있음. 이 파일은 그 결과로 지금 DB에 있는 모양임

-- ===== 1. 테이블과 제약 =====

create table public.qz_profiles (
  user_id uuid not null,
  display_name text not null,
  role text not null,
  created_at timestamp with time zone not null default now(),
  constraint qz_profiles_pkey PRIMARY KEY (user_id),
  constraint qz_profiles_role_check CHECK ((role = ANY (ARRAY['setter'::text, 'player'::text]))),
  constraint qz_profiles_display_name_length CHECK ((char_length(display_name) <= 40)),
  constraint qz_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

create table public.qz_contests (
  id uuid not null default gen_random_uuid(),
  setter_id uuid not null,
  title text not null,
  starts_at timestamp with time zone not null,
  ends_at timestamp with time zone not null,
  created_at timestamp with time zone not null default now(),
  constraint qz_contests_pkey PRIMARY KEY (id),
  constraint qz_contests_length CHECK ((((ends_at - starts_at) >= '00:06:00'::interval) AND ((ends_at - starts_at) <= '24:00:00'::interval))),
  constraint qz_contests_title_length CHECK ((char_length(title) <= 100)),
  constraint qz_contests_setter_id_fkey FOREIGN KEY (setter_id) REFERENCES qz_profiles(user_id)
);

create table public.qz_contest_sources (
  contest_id uuid not null,
  source_text text not null default ''::text,
  updated_at timestamp with time zone not null default now(),
  constraint qz_contest_sources_pkey PRIMARY KEY (contest_id),
  constraint qz_contest_sources_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES qz_contests(id) ON DELETE CASCADE
);

create table public.qz_questions (
  id uuid not null default gen_random_uuid(),
  contest_id uuid not null,
  body text not null,
  choices text[] not null,
  correct_choice smallint not null,
  approved boolean not null default false,
  criterion text,
  evidence text,
  evidence_source text,
  origin text not null default 'manual'::text,
  created_at timestamp with time zone not null default now(),
  constraint qz_questions_pkey PRIMARY KEY (id),
  constraint qz_questions_choices_check CHECK ((cardinality(choices) = 4)),
  constraint qz_questions_correct_choice_check CHECK (((correct_choice >= 1) AND (correct_choice <= 4))),
  constraint qz_questions_origin_check CHECK ((origin = ANY (ARRAY['manual'::text, 'ai'::text]))),
  constraint qz_questions_choices_1d CHECK ((array_ndims(choices) = 1)),
  constraint qz_questions_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES qz_contests(id) ON DELETE CASCADE
);

create table public.qz_attempts (
  id uuid not null default gen_random_uuid(),
  contest_id uuid not null,
  player_id uuid not null,
  started_at timestamp with time zone not null default now(),
  submitted_at timestamp with time zone,
  score integer,
  is_late boolean not null default false,
  leave_count integer not null default 0,
  question_order uuid[] not null default '{}'::uuid[],
  choice_orders jsonb not null default '{}'::jsonb,
  constraint qz_attempts_pkey PRIMARY KEY (id),
  constraint qz_attempts_once UNIQUE (contest_id, player_id),
  constraint qz_attempts_leave_count_check CHECK ((leave_count >= 0)),
  constraint qz_attempts_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES qz_contests(id) ON DELETE CASCADE,
  constraint qz_attempts_player_id_fkey FOREIGN KEY (player_id) REFERENCES qz_profiles(user_id)
);

create table public.qz_responses (
  attempt_id uuid not null,
  question_id uuid not null,
  choice smallint not null,
  constraint qz_responses_pkey PRIMARY KEY (attempt_id, question_id),
  constraint qz_responses_choice_check CHECK (((choice >= 1) AND (choice <= 4))),
  constraint qz_responses_attempt_id_fkey FOREIGN KEY (attempt_id) REFERENCES qz_attempts(id) ON DELETE CASCADE,
  constraint qz_responses_question_id_fkey FOREIGN KEY (question_id) REFERENCES qz_questions(id) ON DELETE CASCADE
);

-- ===== 2. 인덱스(제약이 만든 것 빼고) =====

CREATE INDEX qz_contests_setter_idx ON public.qz_contests USING btree (setter_id);

CREATE INDEX qz_questions_contest_idx ON public.qz_questions USING btree (contest_id);

CREATE INDEX qz_attempts_player_idx ON public.qz_attempts USING btree (player_id);

CREATE INDEX qz_responses_question_idx ON public.qz_responses USING btree (question_id);

-- ===== 3. 행 수준 보안(RLS) 켜기 =====

alter table public.qz_profiles enable row level security;

alter table public.qz_contests enable row level security;

alter table public.qz_contest_sources enable row level security;

alter table public.qz_questions enable row level security;

alter table public.qz_attempts enable row level security;

alter table public.qz_responses enable row level security;

-- ===== 4. 함수(쓰기 경로·검사·잠금 트리거 함수) =====

CREATE OR REPLACE FUNCTION public.qz_clean(p_text text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select btrim(regexp_replace(
           regexp_replace(normalize(coalesce(p_text, ''), NFC), '[\xad\x180e\x200b-\x200f\x2060-\x2064\xfeff]', '', 'g'),
           '[\s\x85\xa0\x115f\x1160\x1680\x2000-\x200a\x2028\x2029\x202f\x205f\x2800\x3000\x3164\xffa0]+', ' ', 'g'));
$function$
;

CREATE OR REPLACE FUNCTION public.qz_choose_role(p_role text, p_display_name text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_uid  uuid := auth.uid();
  v_name text := btrim(coalesce(p_display_name, ''));
begin
  if v_uid is null then
    raise exception '막힘: 로그인이 필요함';
  end if;
  if p_role is null or p_role not in ('setter', 'player') then
    raise exception '막힘: 역할은 출제자(setter)나 응시자(player)만 고를 수 있음';
  end if;
  if qz_clean(v_name) = '' then
    raise exception '막힘: 이름을 입력해야 함';
  end if;
  if char_length(v_name) > 40 then
    raise exception '막힘: 이름은 40자까지 넣을 수 있음';
  end if;
  if exists (select 1 from qz_profiles where user_id = v_uid) then
    raise exception '막힘: 역할은 이미 정해져 있어 다시 고를 수 없음';
  end if;

  insert into qz_profiles (user_id, display_name, role) values (v_uid, v_name, p_role);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_profiles_lock()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if new.role is distinct from old.role then
    raise exception '막힘: 역할은 바꿀 수 없음';
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_assert_contest_input(p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if auth.uid() is null then
    raise exception '막힘: 로그인이 필요함';
  end if;
  if not exists (select 1 from qz_profiles where user_id = auth.uid() and role = 'setter') then
    raise exception '막힘: 출제자만 대회를 열거나 고칠 수 있음';
  end if;
  if qz_clean(p_title) = '' then
    raise exception '막힘: 제목을 입력해야 함';
  end if;
  if char_length(btrim(p_title)) > 100 then
    raise exception '막힘: 대회 이름은 100자까지 넣을 수 있음';
  end if;
  if p_starts_at is null or p_ends_at is null then
    raise exception '막힘: 시작 시각과 종료 시각을 입력해야 함';
  end if;
  if p_starts_at <= now() then
    raise exception '막힘: 시작 시각은 지금 이후여야 함';
  end if;
  if p_ends_at - p_starts_at < interval '6 minutes' or p_ends_at - p_starts_at > interval '24 hours' then
    raise exception '막힘: 대회 길이는 6분 이상 24시간 이하여야 함';
  end if;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_assert_my_future_contest(p_contest_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_contest qz_contests%rowtype;
begin
  select * into v_contest from qz_contests where id = p_contest_id;
  if not found or v_contest.setter_id is distinct from auth.uid() then
    raise exception '막힘: 내가 연 대회만 고칠 수 있음';
  end if;
  if v_contest.starts_at <= now() then
    raise exception '막힘: 시작한 대회는 고칠 수 없음';
  end if;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_create_contest(p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_id uuid;
begin
  perform qz_assert_contest_input(p_title, p_starts_at, p_ends_at);
  insert into qz_contests (setter_id, title, starts_at, ends_at)
    values (auth.uid(), btrim(p_title), p_starts_at, p_ends_at)
    returning id into v_id;
  return v_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_update_contest(p_id uuid, p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  perform qz_assert_contest_input(p_title, p_starts_at, p_ends_at);
  perform qz_assert_my_future_contest(p_id);
  update qz_contests
     set title = btrim(p_title), starts_at = p_starts_at, ends_at = p_ends_at
   where id = p_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_save_source(p_contest_id uuid, p_source_text text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if auth.uid() is null then
    raise exception '막힘: 로그인이 필요함';
  end if;
  perform qz_assert_my_future_contest(p_contest_id);
  insert into qz_contest_sources (contest_id, source_text, updated_at)
    values (p_contest_id, coalesce(p_source_text, ''), now())
    on conflict (contest_id) do update
      set source_text = excluded.source_text, updated_at = excluded.updated_at;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_contests_lock()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if old.starts_at <= now() then
    raise exception '막힘: 시작한 대회는 고치거나 지울 수 없음';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_sources_lock()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_question_problem(p_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
  if qz_clean(v_source) = '' then
    return '대회의 자료가 없음. 먼저 자료를 저장해야 함';
  end if;

  if qz_clean(q.body || ' ' || array_to_string(q.choices, ' ')) ~ '(가장|최초|최고|제일|최대|최소)'
     and qz_clean(q.criterion) = '' then
    return '최상급 표현이 있는 문항은 판단 기준을 채워야 함';
  end if;

  if qz_clean(q.evidence) = '' then
    return '근거 문장을 채워야 함';
  end if;
  if position(qz_clean(q.evidence) in qz_clean(v_source)) = 0 then
    return '근거 문장이 대회의 자료에 없음';
  end if;

  if qz_clean(q.evidence_source) = '' then
    return '근거의 출처를 채워야 함';
  end if;

  select array_agg(qz_clean(c)) into v_trimmed from unnest(q.choices) as c;
  if exists (select 1 from unnest(v_trimmed) as c where c = '') then
    return '빈 선택지가 있음';
  end if;
  if (select count(distinct c) from unnest(v_trimmed) as c) < 4 then
    return '선택지 4개가 서로 달라야 함';
  end if;

  return null;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_assert_my_future_question(p_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_save_question(p_contest_id uuid, p_body text, p_choices text[], p_correct integer, p_criterion text, p_evidence text, p_evidence_source text, p_origin text DEFAULT 'manual'::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception '막힘: 로그인이 필요함';
  end if;
  perform qz_assert_my_future_contest(p_contest_id);
  if qz_clean(p_body) = '' then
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_check_question(p_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  perform qz_assert_my_future_question(p_id);
  return qz_question_problem(p_id);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_approve_question(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_unapprove_question(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  perform qz_assert_my_future_question(p_id);
  if not (select approved from qz_questions where id = p_id) then
    raise exception '막힘: 승인하지 않은 문항임';
  end if;
  update qz_questions set approved = false where id = p_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_delete_question(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  perform qz_assert_my_future_question(p_id);
  delete from qz_questions where id = p_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_questions_lock()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_lock_my_attempt(p_attempt_id uuid)
 RETURNS qz_attempts
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_start_attempt(p_contest_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_my_attempt(p_contest_id uuid)
 RETURNS TABLE(attempt_id uuid, started_at timestamp with time zone, submitted_at timestamp with time zone, is_late boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select a.id, a.started_at, a.submitted_at, a.is_late
    from qz_attempts a
   where a.contest_id = p_contest_id and a.player_id = auth.uid();
$function$
;

CREATE OR REPLACE FUNCTION public.qz_get_attempt(p_attempt_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  a qz_attempts%rowtype;
begin
  a := qz_lock_my_attempt(p_attempt_id);
  return jsonb_build_object(
    'attempt_id',   a.id,
    'started_at',   a.started_at,
    'deadline',     a.started_at + interval '5 minutes',
    'server_now',   now(),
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_submit_attempt(p_attempt_id uuid, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_record_leave(p_attempt_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_attempts_lock()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_responses_lock()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_my_answers(p_contest_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_a qz_attempts;
  v_reveal_at timestamptz;
  v_revealed boolean;
begin
  select * into v_a from qz_attempts where contest_id = p_contest_id and player_id = auth.uid();
  if not found then
    raise exception '막힘: 이 대회에 내 응시가 없음';
  end if;
  if v_a.submitted_at is null then
    raise exception '막힘: 제출한 뒤에만 결과를 볼 수 있음';
  end if;
  select c.ends_at + interval '5 minutes' into v_reveal_at from qz_contests c where c.id = p_contest_id;
  v_revealed := now() >= v_reveal_at;

  return jsonb_build_object(
    'score', v_a.score,
    'submitted_at', v_a.submitted_at,
    'is_late', v_a.is_late,
    'reveal_at', v_reveal_at,
    'revealed', v_revealed,
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object(
               'question_id', q.id,
               'body', q.body,
               'my_choice_text', q.choices[r.choice],
               'correct_choice_text', case when v_revealed then q.choices[q.correct_choice] end)
             order by o.ord)
        from unnest(v_a.question_order) with ordinality as o(qid, ord)
        join qz_questions q on q.id = o.qid
        left join qz_responses r on r.attempt_id = v_a.id and r.question_id = q.id), '[]'::jsonb));
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_leaderboard(p_contest_id uuid)
 RETURNS TABLE(rank bigint, name text, score integer, elapsed integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select rank() over (order by t.score desc, t.elapsed asc), t.name, t.score, t.elapsed
    from (select p.display_name as name, a.score,
                 floor(extract(epoch from a.submitted_at - a.started_at))::int as elapsed
            from qz_attempts a
            join qz_profiles p on p.user_id = a.player_id
           where a.contest_id = p_contest_id
             and a.submitted_at is not null
             and not a.is_late) t
   order by 1, 2;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_attempt_list(p_contest_id uuid)
 RETURNS TABLE(name text, started_at timestamp with time zone, submitted_at timestamp with time zone, is_late boolean, leave_count integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
begin
  if not exists (select 1 from qz_contests c where c.id = p_contest_id and c.setter_id = auth.uid()) then
    raise exception '막힘: 대회를 연 출제자만 응시 목록을 볼 수 있음';
  end if;
  return query
    select p.display_name, a.started_at, a.submitted_at, a.is_late, a.leave_count
      from qz_attempts a
      join qz_profiles p on p.user_id = a.player_id
     where a.contest_id = p_contest_id
     order by a.started_at;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_contest_view(p_contest_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_c qz_contests;
  v_owner boolean;
  v jsonb;
begin
  select * into v_c from qz_contests where id = p_contest_id;
  if not found then
    raise exception '막힘: 대회가 없음';
  end if;
  v_owner := coalesce(v_c.setter_id = auth.uid(), false);
  v := jsonb_build_object(
    'id', v_c.id,
    'title', v_c.title,
    'starts_at', v_c.starts_at,
    'ends_at', v_c.ends_at,
    'setter_name', (select display_name from qz_profiles where user_id = v_c.setter_id),
    'is_owner', v_owner,
    'approved_count', (select count(*) from qz_questions where contest_id = v_c.id and approved));
  if v_owner then
    v := v || jsonb_build_object(
      'source_text', (select source_text from qz_contest_sources where contest_id = v_c.id),
      'questions', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'id', q.id, 'body', q.body, 'choices', to_jsonb(q.choices),
                 'correct_choice', q.correct_choice, 'approved', q.approved,
                 'criterion', q.criterion, 'evidence', q.evidence,
                 'evidence_source', q.evidence_source, 'origin', q.origin)
               order by q.created_at, q.id)
          from qz_questions q where q.contest_id = v_c.id), '[]'::jsonb));
  end if;
  return v;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.qz_attempts_lock_insert_delete()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.qz_server_now()
 RETURNS timestamp with time zone
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select now();
$function$
;

-- ===== 5. 잠금 트리거 =====

CREATE TRIGGER qz_profiles_lock BEFORE UPDATE ON public.qz_profiles FOR EACH ROW EXECUTE FUNCTION qz_profiles_lock();

CREATE TRIGGER qz_contests_lock BEFORE DELETE OR UPDATE ON public.qz_contests FOR EACH ROW EXECUTE FUNCTION qz_contests_lock();

CREATE TRIGGER qz_sources_lock BEFORE INSERT OR DELETE OR UPDATE ON public.qz_contest_sources FOR EACH ROW EXECUTE FUNCTION qz_sources_lock();

CREATE TRIGGER qz_questions_lock BEFORE INSERT OR DELETE OR UPDATE ON public.qz_questions FOR EACH ROW EXECUTE FUNCTION qz_questions_lock();

CREATE TRIGGER qz_attempts_lock BEFORE UPDATE ON public.qz_attempts FOR EACH ROW EXECUTE FUNCTION qz_attempts_lock();

CREATE TRIGGER qz_responses_lock BEFORE INSERT OR DELETE OR UPDATE ON public.qz_responses FOR EACH ROW EXECUTE FUNCTION qz_responses_lock();

CREATE TRIGGER qz_attempts_lock_insert_delete BEFORE INSERT OR DELETE ON public.qz_attempts FOR EACH ROW EXECUTE FUNCTION qz_attempts_lock_insert_delete();

-- ===== 6. 읽기 정책 =====

create policy qz_attempts_read_own on public.qz_attempts as permissive for select to authenticated
  using ((player_id = ( SELECT auth.uid() AS uid)));

create policy qz_sources_read_setter on public.qz_contest_sources as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM qz_contests c
  WHERE ((c.id = qz_contest_sources.contest_id) AND (c.setter_id = ( SELECT auth.uid() AS uid))))));

create policy qz_contests_read_all on public.qz_contests as permissive for select to anon, authenticated
  using (true);

create policy qz_profiles_read_own on public.qz_profiles as permissive for select to authenticated
  using ((user_id = ( SELECT auth.uid() AS uid)));

create policy qz_questions_read_setter on public.qz_questions as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM qz_contests c
  WHERE ((c.id = qz_questions.contest_id) AND (c.setter_id = ( SELECT auth.uid() AS uid))))));

create policy qz_responses_read_own on public.qz_responses as permissive for select to authenticated
  using ((EXISTS ( SELECT 1
   FROM qz_attempts a
  WHERE ((a.id = qz_responses.attempt_id) AND (a.player_id = ( SELECT auth.uid() AS uid))))));

-- ===== 7. 테이블 권한(쓰기는 모두 막고 읽기만) =====

revoke all on table public.qz_profiles from anon, authenticated;
grant select on table public.qz_profiles to authenticated;

revoke all on table public.qz_contests from anon, authenticated;
grant select on table public.qz_contests to authenticated;
grant select (ends_at, id, starts_at, title) on table public.qz_contests to anon;

revoke all on table public.qz_contest_sources from anon, authenticated;
grant select on table public.qz_contest_sources to authenticated;

revoke all on table public.qz_questions from anon, authenticated;
grant select on table public.qz_questions to authenticated;

revoke all on table public.qz_attempts from anon, authenticated;
grant select on table public.qz_attempts to authenticated;

revoke all on table public.qz_responses from anon, authenticated;
grant select on table public.qz_responses to authenticated;

-- ===== 8. 함수 실행 권한 =====

revoke all on function public.qz_clean(p_text text) from public, anon, authenticated;

revoke all on function public.qz_choose_role(p_role text, p_display_name text) from public, anon, authenticated;
grant execute on function public.qz_choose_role(p_role text, p_display_name text) to authenticated;

revoke all on function public.qz_profiles_lock() from public, anon, authenticated;

revoke all on function public.qz_assert_contest_input(p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone) from public, anon, authenticated;

revoke all on function public.qz_assert_my_future_contest(p_contest_id uuid) from public, anon, authenticated;

revoke all on function public.qz_create_contest(p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone) from public, anon, authenticated;
grant execute on function public.qz_create_contest(p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone) to authenticated;

revoke all on function public.qz_update_contest(p_id uuid, p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone) from public, anon, authenticated;
grant execute on function public.qz_update_contest(p_id uuid, p_title text, p_starts_at timestamp with time zone, p_ends_at timestamp with time zone) to authenticated;

revoke all on function public.qz_save_source(p_contest_id uuid, p_source_text text) from public, anon, authenticated;
grant execute on function public.qz_save_source(p_contest_id uuid, p_source_text text) to authenticated;

revoke all on function public.qz_contests_lock() from public, anon, authenticated;

revoke all on function public.qz_sources_lock() from public, anon, authenticated;

revoke all on function public.qz_question_problem(p_id uuid) from public, anon, authenticated;

revoke all on function public.qz_assert_my_future_question(p_id uuid) from public, anon, authenticated;

revoke all on function public.qz_save_question(p_contest_id uuid, p_body text, p_choices text[], p_correct integer, p_criterion text, p_evidence text, p_evidence_source text, p_origin text) from public, anon, authenticated;
grant execute on function public.qz_save_question(p_contest_id uuid, p_body text, p_choices text[], p_correct integer, p_criterion text, p_evidence text, p_evidence_source text, p_origin text) to authenticated;

revoke all on function public.qz_check_question(p_id uuid) from public, anon, authenticated;
grant execute on function public.qz_check_question(p_id uuid) to authenticated;

revoke all on function public.qz_approve_question(p_id uuid) from public, anon, authenticated;
grant execute on function public.qz_approve_question(p_id uuid) to authenticated;

revoke all on function public.qz_unapprove_question(p_id uuid) from public, anon, authenticated;
grant execute on function public.qz_unapprove_question(p_id uuid) to authenticated;

revoke all on function public.qz_delete_question(p_id uuid) from public, anon, authenticated;
grant execute on function public.qz_delete_question(p_id uuid) to authenticated;

revoke all on function public.qz_questions_lock() from public, anon, authenticated;

revoke all on function public.qz_lock_my_attempt(p_attempt_id uuid) from public, anon, authenticated;

revoke all on function public.qz_start_attempt(p_contest_id uuid) from public, anon, authenticated;
grant execute on function public.qz_start_attempt(p_contest_id uuid) to authenticated;

revoke all on function public.qz_my_attempt(p_contest_id uuid) from public, anon, authenticated;
grant execute on function public.qz_my_attempt(p_contest_id uuid) to authenticated;

revoke all on function public.qz_get_attempt(p_attempt_id uuid) from public, anon, authenticated;
grant execute on function public.qz_get_attempt(p_attempt_id uuid) to authenticated;

revoke all on function public.qz_submit_attempt(p_attempt_id uuid, p_answers jsonb) from public, anon, authenticated;
grant execute on function public.qz_submit_attempt(p_attempt_id uuid, p_answers jsonb) to authenticated;

revoke all on function public.qz_record_leave(p_attempt_id uuid) from public, anon, authenticated;
grant execute on function public.qz_record_leave(p_attempt_id uuid) to authenticated;

revoke all on function public.qz_attempts_lock() from public, anon, authenticated;

revoke all on function public.qz_responses_lock() from public, anon, authenticated;

revoke all on function public.qz_my_answers(p_contest_id uuid) from public, anon, authenticated;
grant execute on function public.qz_my_answers(p_contest_id uuid) to authenticated;

revoke all on function public.qz_leaderboard(p_contest_id uuid) from public, anon, authenticated;
grant execute on function public.qz_leaderboard(p_contest_id uuid) to anon;
grant execute on function public.qz_leaderboard(p_contest_id uuid) to authenticated;

revoke all on function public.qz_attempt_list(p_contest_id uuid) from public, anon, authenticated;
grant execute on function public.qz_attempt_list(p_contest_id uuid) to authenticated;

revoke all on function public.qz_contest_view(p_contest_id uuid) from public, anon, authenticated;
grant execute on function public.qz_contest_view(p_contest_id uuid) to anon;
grant execute on function public.qz_contest_view(p_contest_id uuid) to authenticated;

revoke all on function public.qz_attempts_lock_insert_delete() from public, anon, authenticated;

revoke all on function public.qz_server_now() from public, anon, authenticated;
grant execute on function public.qz_server_now() to authenticated;
