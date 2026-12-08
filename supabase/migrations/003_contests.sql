-- 작성: 2026-12-09 05:20 KST
-- 과제 5: 대회 개최·고침(qz_create_contest, qz_update_contest), 자료 저장(qz_save_source), 시작 뒤 잠금 트리거
-- 함수 공통 규칙: security definer, search_path 고정, public·anon 실행 권한 회수, authenticated만 실행

-- 내부 도우미: 출제자인지, 제목·시각이 규칙에 맞는지 검사(직접 부를 수 없음)
create or replace function public.qz_assert_contest_input(p_title text, p_starts_at timestamptz, p_ends_at timestamptz)
returns void
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception '막힘: 로그인이 필요함';
  end if;
  if not exists (select 1 from qz_profiles where user_id = auth.uid() and role = 'setter') then
    raise exception '막힘: 출제자만 대회를 열거나 고칠 수 있음';
  end if;
  if btrim(coalesce(p_title, '')) = '' then
    raise exception '막힘: 제목을 입력해야 함';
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
$$;

revoke execute on function public.qz_assert_contest_input(text, timestamptz, timestamptz) from public, anon, authenticated;

-- 내부 도우미: 내 대회이고 아직 시작 전인지 검사(직접 부를 수 없음)
create or replace function public.qz_assert_my_future_contest(p_contest_id uuid)
returns void
language plpgsql
set search_path = public
as $$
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
$$;

revoke execute on function public.qz_assert_my_future_contest(uuid) from public, anon, authenticated;

create or replace function public.qz_create_contest(p_title text, p_starts_at timestamptz, p_ends_at timestamptz)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  perform qz_assert_contest_input(p_title, p_starts_at, p_ends_at);
  insert into qz_contests (setter_id, title, starts_at, ends_at)
    values (auth.uid(), btrim(p_title), p_starts_at, p_ends_at)
    returning id into v_id;
  return v_id;
end;
$$;

revoke execute on function public.qz_create_contest(text, timestamptz, timestamptz) from public, anon;
grant execute on function public.qz_create_contest(text, timestamptz, timestamptz) to authenticated;

create or replace function public.qz_update_contest(p_id uuid, p_title text, p_starts_at timestamptz, p_ends_at timestamptz)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform qz_assert_contest_input(p_title, p_starts_at, p_ends_at);
  perform qz_assert_my_future_contest(p_id);
  update qz_contests
     set title = btrim(p_title), starts_at = p_starts_at, ends_at = p_ends_at
   where id = p_id;
end;
$$;

revoke execute on function public.qz_update_contest(uuid, text, timestamptz, timestamptz) from public, anon;
grant execute on function public.qz_update_contest(uuid, text, timestamptz, timestamptz) to authenticated;

-- 자료는 대회마다 1개: 있으면 고치고 없으면 넣음
create or replace function public.qz_save_source(p_contest_id uuid, p_source_text text)
returns void
language plpgsql
security definer
set search_path = public
as $$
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
$$;

revoke execute on function public.qz_save_source(uuid, text) from public, anon;
grant execute on function public.qz_save_source(uuid, text) to authenticated;

-- 시작한 대회는 어떤 경로로도 고치거나 지울 수 없음(관리자 권한 포함)
create or replace function public.qz_contests_lock()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.starts_at <= now() then
    raise exception '막힘: 시작한 대회는 고치거나 지울 수 없음';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke execute on function public.qz_contests_lock() from public, anon, authenticated;

create trigger qz_contests_lock
  before update or delete on public.qz_contests
  for each row execute function public.qz_contests_lock();

-- 시작한 대회의 자료는 넣거나 고치거나 지울 수 없음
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
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke execute on function public.qz_sources_lock() from public, anon, authenticated;

create trigger qz_sources_lock
  before insert or update or delete on public.qz_contest_sources
  for each row execute function public.qz_sources_lock();
