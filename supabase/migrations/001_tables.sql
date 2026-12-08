-- 작성: 2026-12-09 04:30 KST
-- 과제 3: 퀴즈 테이블, 제약, RLS 기본 차단, 테이블 권한(DESIGN 3.1~3.2절)
-- 원칙: 쓰기는 테이블에 직접 하지 않고 DB 함수(이후 마이그레이션)로만 함

-- 1. 테이블 ---------------------------------------------------------------

create table public.qz_profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role         text not null check (role in ('setter', 'player')),
  created_at   timestamptz not null default now()
);

create table public.qz_contests (
  id         uuid primary key default gen_random_uuid(),
  setter_id  uuid not null references public.qz_profiles (user_id),
  title      text not null,
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  created_at timestamptz not null default now(),
  -- 대회 길이 6분 이상 24시간 이하(공고 2.2절 3번)
  constraint qz_contests_length check (ends_at - starts_at between interval '6 minutes' and interval '24 hours')
);

-- 대회의 자료. 응시자에게 보이면 근거 문장이 답의 단서가 되므로 대회와 나눔(DESIGN 3.1절)
create table public.qz_contest_sources (
  contest_id  uuid primary key references public.qz_contests (id) on delete cascade,
  source_text text not null default '',
  updated_at  timestamptz not null default now()
);

create table public.qz_questions (
  id              uuid primary key default gen_random_uuid(),
  contest_id      uuid not null references public.qz_contests (id) on delete cascade,
  body            text not null,
  choices         text[] not null check (cardinality(choices) = 4),
  correct_choice  smallint not null check (correct_choice between 1 and 4),
  approved        boolean not null default false,
  criterion       text,
  evidence        text,
  evidence_source text,
  origin          text not null default 'manual' check (origin in ('manual', 'ai')),
  created_at      timestamptz not null default now()
);

create table public.qz_attempts (
  id             uuid primary key default gen_random_uuid(),
  contest_id     uuid not null references public.qz_contests (id) on delete cascade,
  player_id      uuid not null references public.qz_profiles (user_id),
  started_at     timestamptz not null default now(),
  submitted_at   timestamptz,
  score          integer,
  is_late        boolean not null default false,
  leave_count    integer not null default 0 check (leave_count >= 0),
  question_order uuid[] not null default '{}',
  choice_orders  jsonb not null default '{}'::jsonb,
  -- 한 대회에 한 번만 응시(공고 2.2절 4번)
  constraint qz_attempts_once unique (contest_id, player_id)
);

create table public.qz_responses (
  attempt_id  uuid not null references public.qz_attempts (id) on delete cascade,
  question_id uuid not null references public.qz_questions (id) on delete cascade,
  choice      smallint not null check (choice between 1 and 4),
  primary key (attempt_id, question_id)
);

create index qz_contests_setter_idx on public.qz_contests (setter_id);
create index qz_questions_contest_idx on public.qz_questions (contest_id);
create index qz_attempts_player_idx on public.qz_attempts (player_id);
create index qz_responses_question_idx on public.qz_responses (question_id);

-- 2. RLS 켜기 -------------------------------------------------------------

alter table public.qz_profiles        enable row level security;
alter table public.qz_contests        enable row level security;
alter table public.qz_contest_sources enable row level security;
alter table public.qz_questions       enable row level security;
alter table public.qz_attempts        enable row level security;
alter table public.qz_responses       enable row level security;

-- 3. 테이블 권한: 모두 거둔 뒤 읽기만 다시 줌 ------------------------------

revoke all on public.qz_profiles, public.qz_contests, public.qz_contest_sources,
              public.qz_questions, public.qz_attempts, public.qz_responses
  from anon, authenticated;

grant select on public.qz_contests to anon;
grant select on public.qz_profiles, public.qz_contests, public.qz_contest_sources,
                public.qz_questions, public.qz_attempts, public.qz_responses
  to authenticated;

-- 4. 읽기 정책(쓰기 정책은 두지 않음) --------------------------------------

create policy qz_profiles_read_own on public.qz_profiles
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy qz_contests_read_all on public.qz_contests
  for select to anon, authenticated
  using (true);

create policy qz_sources_read_setter on public.qz_contest_sources
  for select to authenticated
  using (exists (select 1 from public.qz_contests c
                  where c.id = contest_id and c.setter_id = (select auth.uid())));

create policy qz_questions_read_setter on public.qz_questions
  for select to authenticated
  using (exists (select 1 from public.qz_contests c
                  where c.id = contest_id and c.setter_id = (select auth.uid())));

create policy qz_attempts_read_own on public.qz_attempts
  for select to authenticated
  using (player_id = (select auth.uid()));

create policy qz_responses_read_own on public.qz_responses
  for select to authenticated
  using (exists (select 1 from public.qz_attempts a
                  where a.id = attempt_id and a.player_id = (select auth.uid())));
