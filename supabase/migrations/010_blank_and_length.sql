-- 작성: 2026-12-12 23:53 KST
-- 최종 검토 E42의 1·5번 고침. 시험: supabase/tests/10_blank_and_length.sql
-- 1번: btrim()은 보통 빈칸만 지워서 탭·전각 빈칸·폭 0 문자만 넣은 판단 기준·근거·출처가 승인됐음(공고 2.5절 3번).
--      빈칸인지 보거나 서로 견줄 때만 qz_clean()으로 정리한 글을 씀. 저장하는 글과 승인 조건 4가지 자체는 바꾸지 않음
-- 5번: 화면의 입력 제한(대회 이름 100자, 이름 40자)을 DB에도 둠. 다른 칸은 화면에도 제한이 없어 두지 않음

-- 견주기용으로 글을 정리함: 자모를 합치고(NFC), 폭 0 문자를 지우고, 온갖 빈칸을 보통 빈칸 하나로 줄이고, 앞뒤를 지움
-- 대소문자, 전각·반각 글자, 아래 첨자는 그대로 둠(서로 다른 선택지일 수 있음)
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
revoke all on function public.qz_clean(text) from public, anon, authenticated;

-- 1번: 승인 조건 검사(004와 같은 조건, 같은 안내문)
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

-- 1번: 문항 본문(007과 같고 빈칸 검사만 바꿈)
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

-- 1·5번: 대회 이름(003과 같고 빈칸 검사와 글자 수만 바꿈)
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

-- 1·5번: 이름(002와 같고 빈칸 검사와 글자 수만 바꿈)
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

-- 5번: 함수를 거치지 않아도 지켜지게 제약으로도 둠
alter table public.qz_contests add constraint qz_contests_title_length check (char_length(title) <= 100);
alter table public.qz_profiles add constraint qz_profiles_display_name_length check (char_length(display_name) <= 40);
