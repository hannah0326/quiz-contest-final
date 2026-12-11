-- 작성: 2026-12-12 00:39 KST
-- 과제 14 접근 설정 바꾸기(공고 3.3절 4번): 외부인(anon)은 qz_contests의 첫 화면에 필요한 4개 열만 읽음
--   setter_id(출제자 계정 id)·created_at은 외부인에게 막음. 로그인한 사용자와 외부인용 함수는 그대로
-- _fixtures.sql 뒤에 이어 붙여 실행함(진행 중 대회 C1)
select plan(6);

set local role anon;
set local request.jwt.claim.sub = '';

insert into tap_out(line) select throws_ok(
  $$select setter_id from qz_contests$$, '42501', null, '외부인은 setter_id를 못 읽음');
insert into tap_out(line) select throws_ok(
  $$select created_at from qz_contests$$, '42501', null, '외부인은 created_at을 못 읽음');
insert into tap_out(line) select throws_ok(
  $$select * from qz_contests$$, '42501', null, '외부인의 select * 는 막힘');
insert into tap_out(line) select lives_ok(
  $$select id, title, starts_at, ends_at from qz_contests$$, '외부인은 첫 화면의 4개 열을 읽음');
insert into tap_out(line) select ok(
  (qz_contest_view('00000000-0000-0000-0000-0000000000c1') ->> 'title') is not null, '외부인용 qz_contest_view는 그대로 됨');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into tap_out(line) select lives_ok(
  $$select setter_id, created_at from qz_contests$$, '로그인한 사용자 권한은 그대로');

reset role;
select string_agg(line, E'\n' order by n) || E'\n' || coalesce((select string_agg(f, E'\n') from finish() f), '') as tap
  from tap_out;
rollback;
