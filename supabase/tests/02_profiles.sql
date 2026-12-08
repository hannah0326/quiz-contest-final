-- 작성: 2026-12-09 04:55 KST
-- 과제 4 시험: 역할 선택(qz_choose_role)과 역할 잠금(qz_profiles_lock)
-- _fixtures.sql 뒤에 이어 붙여 실행함

select plan(8);

-- 프로필이 없는 새 사용자 X
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f1', 'new-x@example.test');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f1';
insert into tap_out(line) select throws_like($$select qz_choose_role('admin', '응시자X')$$, '막힘%', '없는 역할은 막힘');
insert into tap_out(line) select throws_like($$select qz_choose_role('player', '   ')$$, '막힘%', '빈 이름은 막힘');
insert into tap_out(line) select lives_ok($$select qz_choose_role('player', '응시자X')$$, '프로필 없는 사용자는 역할을 고름');
insert into tap_out(line) select is((select count(*)::int from qz_profiles), 1, '자기 프로필 행 1개');
insert into tap_out(line) select is((select role from qz_profiles), 'player', '고른 역할이 저장됨');
insert into tap_out(line) select throws_like($$select qz_choose_role('setter', '출제자X')$$, '막힘%', '역할을 다시 고르면 막힘');

-- 외부인은 함수를 부를 수 없음
set local role anon;
insert into tap_out(line) select throws_ok($$select qz_choose_role('player', '외부인')$$, '42501', null, '외부인은 역할 선택을 못 부름');

-- 관리자 권한으로도 역할은 바꿀 수 없음(트리거)
reset role;
insert into tap_out(line) select throws_like(
  $$update qz_profiles set role = 'setter' where user_id = '00000000-0000-0000-0000-0000000000f1'$$,
  '막힘%', 'postgres로도 역할 변경은 트리거가 막음');

select string_agg(line, E'\n' order by n) || E'\n' || coalesce((select string_agg(f, E'\n') from finish() f), '') as tap
  from tap_out;
rollback;
