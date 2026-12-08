-- 작성: 2026-12-09 05:00 KST
-- 과제 4: 역할 선택(qz_choose_role)과 역할 잠금(qz_profiles_lock)
-- 함수 공통 규칙: security definer, search_path 고정, public·anon 실행 권한 회수, authenticated만 실행

create or replace function public.qz_choose_role(p_role text, p_display_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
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
  if v_name = '' then
    raise exception '막힘: 이름을 입력해야 함';
  end if;
  if exists (select 1 from qz_profiles where user_id = v_uid) then
    raise exception '막힘: 역할은 이미 정해져 있어 다시 고를 수 없음';
  end if;

  insert into qz_profiles (user_id, display_name, role) values (v_uid, v_name, p_role);
end;
$$;

revoke execute on function public.qz_choose_role(text, text) from public, anon;
grant execute on function public.qz_choose_role(text, text) to authenticated;

-- 역할은 어떤 경로로도 바꿀 수 없음(관리자 권한 포함)
create or replace function public.qz_profiles_lock()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    raise exception '막힘: 역할은 바꿀 수 없음';
  end if;
  return new;
end;
$$;

revoke execute on function public.qz_profiles_lock() from public, anon, authenticated;

create trigger qz_profiles_lock
  before update on public.qz_profiles
  for each row execute function public.qz_profiles_lock();
