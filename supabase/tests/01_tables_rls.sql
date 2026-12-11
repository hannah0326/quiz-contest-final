-- 작성: 2026-12-09 04:27 KST
-- 과제 3 시험: 테이블, RLS 기본 차단, 테이블 권한(DESIGN 3.1~3.2절)
-- _fixtures.sql 뒤에 이어 붙여 실행함

-- 고침 2026-12-12 KST(E32 3절): 대회 수는 공통 데이터의 대회 C1만 셈. 실제 DB의 시험 대회가 있어도 흔들리지 않게
select plan(39);

-- 구조
insert into tap_out(line) select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'qz\_%'),
  6, 'qz_ 테이블은 6개');
insert into tap_out(line) select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'qz\_%' and c.relrowsecurity),
  6, 'qz_ 테이블 6개 모두 RLS 켜짐');

-- 외부인(anon): 대회만 읽음
set local role anon;
insert into tap_out(line) select is((select count(*)::int from qz_contests where id = '00000000-0000-0000-0000-0000000000c1'), 1, '외부인은 대회 목록을 읽음');
insert into tap_out(line) select throws_ok('select * from qz_profiles', '42501', null, '외부인은 프로필을 못 읽음');
insert into tap_out(line) select throws_ok('select * from qz_contest_sources', '42501', null, '외부인은 자료를 못 읽음');
insert into tap_out(line) select throws_ok('select * from qz_questions', '42501', null, '외부인은 문항을 못 읽음');
insert into tap_out(line) select throws_ok('select * from qz_attempts', '42501', null, '외부인은 응시를 못 읽음');
insert into tap_out(line) select throws_ok('select * from qz_responses', '42501', null, '외부인은 답안을 못 읽음');
insert into tap_out(line) select throws_ok(
  $$insert into qz_contests (setter_id, title, starts_at, ends_at)
    values ('00000000-0000-0000-0000-0000000000a1', 'x', now() + interval '1 hour', now() + interval '2 hours')$$,
  '42501', null, '외부인은 대회를 직접 못 넣음');

-- 응시자 P: 문항·자료·남의 응시를 못 읽음
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into tap_out(line) select is((select count(*)::int from qz_profiles), 1, '응시자는 자기 프로필만 읽음');
insert into tap_out(line) select is((select count(*)::int from qz_contests where id = '00000000-0000-0000-0000-0000000000c1'), 1, '응시자는 대회 목록을 읽음');
insert into tap_out(line) select is((select count(*)::int from qz_questions), 0, '응시자는 문항(정답 포함)을 못 읽음');
insert into tap_out(line) select is((select count(*)::int from qz_contest_sources), 0, '응시자는 자료를 못 읽음');
insert into tap_out(line) select is((select count(*)::int from qz_attempts), 0, '응시자는 남의 응시를 못 읽음');
insert into tap_out(line) select is((select count(*)::int from qz_responses), 0, '응시자는 남의 답안을 못 읽음');

-- 로그인 사용자의 직접 쓰기는 테이블 권한에서 막힘
insert into tap_out(line) select throws_ok(
  $$insert into qz_profiles (user_id, display_name, role) values ('00000000-0000-0000-0000-0000000000b1', 'x', 'setter')$$,
  '42501', null, '프로필 직접 넣기 막힘');
insert into tap_out(line) select throws_ok($$update qz_profiles set role = 'setter'$$, '42501', null, '역할 직접 고치기 막힘');
insert into tap_out(line) select throws_ok($$delete from qz_profiles$$, '42501', null, '프로필 직접 지우기 막힘');
insert into tap_out(line) select throws_ok(
  $$insert into qz_contests (setter_id, title, starts_at, ends_at)
    values ('00000000-0000-0000-0000-0000000000b1', 'x', now() + interval '1 hour', now() + interval '2 hours')$$,
  '42501', null, '대회 직접 넣기 막힘');
insert into tap_out(line) select throws_ok($$update qz_contests set title = 'x'$$, '42501', null, '대회 직접 고치기 막힘');
insert into tap_out(line) select throws_ok($$delete from qz_contests$$, '42501', null, '대회 직접 지우기 막힘');
insert into tap_out(line) select throws_ok(
  $$insert into qz_contest_sources (contest_id, source_text) values ('00000000-0000-0000-0000-0000000000c1', 'x')$$,
  '42501', null, '자료 직접 넣기 막힘');
insert into tap_out(line) select throws_ok($$update qz_contest_sources set source_text = 'x'$$, '42501', null, '자료 직접 고치기 막힘');
insert into tap_out(line) select throws_ok($$delete from qz_contest_sources$$, '42501', null, '자료 직접 지우기 막힘');
insert into tap_out(line) select throws_ok(
  $$insert into qz_questions (contest_id, body, choices, correct_choice)
    values ('00000000-0000-0000-0000-0000000000c1', 'x', array['a','b','c','d'], 1)$$,
  '42501', null, '문항 직접 넣기 막힘');
insert into tap_out(line) select throws_ok($$update qz_questions set approved = true$$, '42501', null, '문항 직접 고치기 막힘');
insert into tap_out(line) select throws_ok($$delete from qz_questions$$, '42501', null, '문항 직접 지우기 막힘');
insert into tap_out(line) select throws_ok(
  $$insert into qz_attempts (contest_id, player_id) values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1')$$,
  '42501', null, '응시 직접 넣기 막힘');
insert into tap_out(line) select throws_ok($$update qz_attempts set score = 99$$, '42501', null, '점수 직접 고치기 막힘');
insert into tap_out(line) select throws_ok($$delete from qz_attempts$$, '42501', null, '응시 직접 지우기 막힘');
insert into tap_out(line) select throws_ok(
  $$insert into qz_responses (attempt_id, question_id, choice) values ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000d2', 1)$$,
  '42501', null, '답안 직접 넣기 막힘');
insert into tap_out(line) select throws_ok($$update qz_responses set choice = 2$$, '42501', null, '답안 직접 고치기 막힘');
insert into tap_out(line) select throws_ok($$delete from qz_responses$$, '42501', null, '답안 직접 지우기 막힘');

-- 응시자 Q: 자기 응시와 답안은 읽음
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
insert into tap_out(line) select is((select count(*)::int from qz_attempts), 1, '응시자는 자기 응시를 읽음');

-- 출제자: 자기 대회의 문항·자료만 읽음
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
insert into tap_out(line) select is((select count(*)::int from qz_questions), 5, '출제자 A는 자기 대회 문항을 읽음');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a2';
insert into tap_out(line) select is((select count(*)::int from qz_questions) + (select count(*)::int from qz_contest_sources), 0,
  '출제자 B는 남의 대회 문항·자료를 못 읽음');

reset role;

-- Supabase가 만든 rls_auto_enable(): 외부인·로그인 사용자는 실행 권한 없음, 자동 RLS는 그대로 작동
insert into tap_out(line) select ok(not has_function_privilege('anon', 'public.rls_auto_enable()', 'execute'),
  '외부인은 rls_auto_enable을 실행 못 함');
insert into tap_out(line) select ok(not has_function_privilege('authenticated', 'public.rls_auto_enable()', 'execute'),
  '로그인 사용자는 rls_auto_enable을 실행 못 함');
create table public.qz_tmp_auto_rls (id int);
insert into tap_out(line) select ok((select relrowsecurity from pg_class where oid = 'public.qz_tmp_auto_rls'::regclass),
  '새 테이블에 RLS가 자동으로 켜짐');

select string_agg(line, E'\n' order by n) || E'\n' || coalesce((select string_agg(f, E'\n') from finish() f), '') as tap
  from tap_out;
rollback;
