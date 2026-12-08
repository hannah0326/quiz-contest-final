-- 작성: 2026-12-09 05:10 KST
-- 과제 5 시험: 대회 개최·고침(qz_create_contest, qz_update_contest), 자료 저장(qz_save_source), 시작 뒤 잠금
-- _fixtures.sql 뒤에 이어 붙여 실행함(시드 대회 c1은 이미 진행 중)

select plan(18);

-- 출제자 A
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
insert into tap_out(line) select lives_ok(
  $$select qz_create_contest('새 대회', now() + interval '1 hour', now() + interval '1 hour 6 minutes')$$,
  '출제자는 길이 6분 대회를 엶');
insert into tap_out(line) select throws_like(
  $$select qz_create_contest('짧은 대회', now() + interval '1 hour', now() + interval '1 hour 5 minutes 59 seconds')$$,
  '막힘%', '길이 5분 59초는 막힘');
insert into tap_out(line) select throws_like(
  $$select qz_create_contest('긴 대회', now() + interval '1 hour', now() + interval '25 hours 1 second')$$,
  '막힘%', '길이 24시간 1초는 막힘');
insert into tap_out(line) select throws_like(
  $$select qz_create_contest('지난 대회', now() - interval '1 minute', now() + interval '1 hour')$$,
  '막힘%', '과거 시작은 막힘');
insert into tap_out(line) select throws_like(
  $$select qz_create_contest('   ', now() + interval '1 hour', now() + interval '2 hours')$$,
  '막힘%', '빈 제목은 막힘');

insert into tap_out(line) select lives_ok(
  $$select qz_save_source((select id from qz_contests where title = '새 대회'), '첫 자료')$$,
  '출제자는 시작 전 자기 대회에 자료를 저장함');
insert into tap_out(line) select lives_ok(
  $$select qz_save_source((select id from qz_contests where title = '새 대회'), '고친 자료')$$,
  '자료를 다시 저장하면 고쳐짐');
insert into tap_out(line) select is(
  (select string_agg(source_text, '|') from qz_contest_sources
    where contest_id = (select id from qz_contests where title = '새 대회')),
  '고친 자료', '자료는 대회마다 1개이고 마지막 내용이 남음');
insert into tap_out(line) select lives_ok(
  $$select qz_update_contest((select id from qz_contests where title = '새 대회'), '고친 대회',
    now() + interval '2 hours', now() + interval '3 hours')$$,
  '출제자는 시작 전 자기 대회를 고침');
insert into tap_out(line) select throws_like(
  $$select qz_update_contest((select id from qz_contests where title = '고친 대회'), '고친 대회',
    now() + interval '2 hours', now() + interval '2 hours 1 minute')$$,
  '막힘%', '고칠 때도 길이 규칙을 지킴');

-- 시작한 대회(c1)는 잠김
insert into tap_out(line) select throws_like(
  $$select qz_update_contest('00000000-0000-0000-0000-0000000000c1', '시험 대회',
    now() + interval '1 hour', now() + interval '2 hours')$$,
  '막힘%', '시작한 대회의 시각은 못 고침');
insert into tap_out(line) select throws_like(
  $$select qz_save_source('00000000-0000-0000-0000-0000000000c1', '바꾼 자료')$$,
  '막힘%', '시작한 대회의 자료는 못 고침');

-- 출제자 B는 A의 대회를 못 건드림
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a2';
insert into tap_out(line) select throws_like(
  $$select qz_update_contest((select id from qz_contests where title = '고친 대회'), '가로챈 대회',
    now() + interval '2 hours', now() + interval '3 hours')$$,
  '막힘%', '출제자 B는 A의 대회를 못 고침');
insert into tap_out(line) select throws_like(
  $$select qz_save_source((select id from qz_contests where title = '고친 대회'), '가로챈 자료')$$,
  '막힘%', '출제자 B는 A의 대회 자료를 못 저장함');

-- 응시자와 외부인은 대회를 못 엶
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into tap_out(line) select throws_like(
  $$select qz_create_contest('응시자 대회', now() + interval '1 hour', now() + interval '2 hours')$$,
  '막힘%', '응시자는 대회를 못 엶');
set local role anon;
insert into tap_out(line) select throws_ok(
  $$select qz_create_contest('외부인 대회', now() + interval '1 hour', now() + interval '2 hours')$$,
  '42501', null, '외부인은 개최 함수를 못 부름');

-- 관리자 권한으로도 시작한 대회는 고치거나 지울 수 없음(트리거)
reset role;
insert into tap_out(line) select throws_like(
  $$update qz_contests set ends_at = ends_at + interval '1 hour' where id = '00000000-0000-0000-0000-0000000000c1'$$,
  '막힘%', 'postgres로도 시작한 대회는 못 고침');
insert into tap_out(line) select throws_like(
  $$delete from qz_contests where id = '00000000-0000-0000-0000-0000000000c1'$$,
  '막힘%', 'postgres로도 시작한 대회는 못 지움');

select string_agg(line, E'\n' order by n) || E'\n' || coalesce((select string_agg(f, E'\n') from finish() f), '') as tap
  from tap_out;
rollback;
