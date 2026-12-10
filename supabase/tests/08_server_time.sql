-- 작성: 2026-12-11 03:40 KST
-- 과제 13 리뷰 S1·Q5: 응시 화면의 남은 시간을 DB 시각 기준으로 셈
--   qz_get_attempt가 server_now(DB now())를 함께 돌려주고, qz_server_now()로 화면이 시각을 다시 맞춤
-- _fixtures.sql 뒤에 이어 붙여 실행함(응시자 Q(b2)의 미제출 응시 e2)
select plan(5);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';

insert into tap_out(line) select ok(
  qz_get_attempt('00000000-0000-0000-0000-0000000000e2') ? 'server_now',
  'qz_get_attempt가 server_now를 돌려줌');
insert into tap_out(line) select is(
  (qz_get_attempt('00000000-0000-0000-0000-0000000000e2') ->> 'server_now')::timestamptz,
  now(), 'server_now는 DB 시각(now())');
insert into tap_out(line) select is(qz_server_now(), now(), 'qz_server_now()는 DB 시각');

reset role;
insert into tap_out(line) select ok(
  has_function_privilege('authenticated', 'public.qz_server_now()', 'execute'), '로그인한 사용자는 qz_server_now 실행 가능');
insert into tap_out(line) select ok(
  not has_function_privilege('anon', 'public.qz_server_now()', 'execute'), '외부인은 qz_server_now 실행 못 함');

select string_agg(line, E'\n' order by n) || E'\n' || coalesce((select string_agg(f, E'\n') from finish() f), '') as tap
  from tap_out;
rollback;
