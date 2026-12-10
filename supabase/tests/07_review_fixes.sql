-- 작성: 2026-12-10 15:31 KST
-- 보안 리뷰 1(docs/review/security-review-01-migrations.md) 지적 1~4번 시험
--   1번: 응시 잠금이 관리자 경로의 점수 조작·제출된 행 INSERT·DELETE를 막음
--   2번: 2차원 배열 선택지를 막음
--   3번: qz_ 함수의 search_path가 public, pg_temp
--   4번: 대소문자만 다른 같은 문항 키를 「막힘」으로 막음
-- _fixtures.sql 뒤에 이어 붙여 실행함(대회 c1 진행 중, 승인 문항 d1~d5, 응시자 Q의 미제출 응시 e2)

-- 막혀야 할 문장은 DO 블록으로 감싸, 막히지 않으면 「막히지 않고 통과됨」 예외로 되돌림(뒤 시험 오염 방지)
select plan(13);

-- 응시자 P의 c1 응시 e7(미제출). 문항 d5(정답 1)에만 정답을 냄 → 맞는 점수는 1
insert into qz_attempts (id, contest_id, player_id, started_at, question_order, choice_orders)
  select '00000000-0000-0000-0000-0000000000e7', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1',
         now(), array_agg(id order by id), jsonb_object_agg(id::text, '[1,2,3,4]'::jsonb)
    from qz_questions where contest_id = '00000000-0000-0000-0000-0000000000c1' and approved;

-- 4번: 같은 문항을 소문자·대문자 키로 두 번 냄
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into tap_out(line) select throws_like(
  $$do $b$ begin perform qz_submit_attempt('00000000-0000-0000-0000-0000000000e7',
      '{"00000000-0000-0000-0000-0000000000d5": 1, "00000000-0000-0000-0000-0000000000D5": 1}'::jsonb); raise exception '막히지 않고 통과됨'; end $b$ $$,
  '막힘%', 't_dup_key: 대소문자만 다른 같은 문항 키는 「막힘」');
reset role;

-- 1번: 관리자(postgres) 경로
insert into qz_responses (attempt_id, question_id, choice)
  values ('00000000-0000-0000-0000-0000000000e7', '00000000-0000-0000-0000-0000000000d5', 1);
insert into tap_out(line) select throws_like(
  $$do $b$ begin update qz_attempts set submitted_at = now(), score = 99, is_late = false where id = '00000000-0000-0000-0000-0000000000e7'; raise exception '막히지 않고 통과됨'; end $b$ $$,
  '막힘%', 't_lock_admin: 답안과 다른 점수로 제출 처리하면 막힘');
insert into tap_out(line) select throws_like(
  $$do $b$ begin update qz_attempts set submitted_at = now() - interval '1 minute', score = 1, is_late = false where id = '00000000-0000-0000-0000-0000000000e7'; raise exception '막히지 않고 통과됨'; end $b$ $$,
  '막힘%', 't_lock_admin: 제출 시각을 서버 시각과 다르게 넣으면 막힘');
insert into tap_out(line) select throws_like(
  $$do $b$ begin update qz_attempts set submitted_at = now(), score = 0, is_late = true where id = '00000000-0000-0000-0000-0000000000e7'; raise exception '막히지 않고 통과됨'; end $b$ $$,
  '막힘%', 't_lock_admin: 지각이 아닌데 지각으로 넣으면 막힘');
insert into tap_out(line) select lives_ok(
  $$update qz_attempts set submitted_at = now(), score = 1, is_late = false where id = '00000000-0000-0000-0000-0000000000e7'$$,
  't_lock_admin: 답안대로 센 점수와 서버 시각으로 하는 제출은 됨');
insert into tap_out(line) select throws_like(
  $$do $b$ begin insert into qz_attempts (contest_id, player_id, started_at, submitted_at, score)
      values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b3', now(), now(), 5); raise exception '막히지 않고 통과됨'; end $b$ $$,
  '막힘%', 't_lock_admin: 처음부터 제출된 응시를 넣으면 막힘');
insert into tap_out(line) select throws_like(
  $$do $b$ begin insert into qz_attempts (contest_id, player_id, started_at)
      values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b3', now() + interval '1 hour'); raise exception '막히지 않고 통과됨'; end $b$ $$,
  '막힘%', 't_lock_admin: 시작 시각을 앞날로 넣으면 막힘');
insert into tap_out(line) select lives_ok(
  $$insert into qz_attempts (contest_id, player_id, started_at)
      values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b3', now())$$,
  't_lock_admin: 미제출 응시를 넣는 것은 됨');
insert into tap_out(line) select throws_like(
  $$do $b$ begin delete from qz_attempts where id = '00000000-0000-0000-0000-0000000000e2'; raise exception '막히지 않고 통과됨'; end $b$ $$,
  '막힘%', 't_lock_admin: 미제출 응시도 지우면 막힘(지우고 다시 응시 못 함)');
insert into tap_out(line) select throws_like(
  $$do $b$ begin delete from qz_attempts where id = '00000000-0000-0000-0000-0000000000e7'; raise exception '막히지 않고 통과됨'; end $b$ $$,
  '막힘%', 't_lock_admin: 제출한 응시를 지우면 막힘');

-- 2번: 2차원 배열 선택지. 시작 전 대회 c20(출제자 A)
insert into qz_contests (id, setter_id, title, starts_at, ends_at) values
  ('00000000-0000-0000-0000-000000000c20', '00000000-0000-0000-0000-0000000000a1', '시작 전 대회', now() + interval '1 hour', now() + interval '2 hours');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
insert into tap_out(line) select throws_like(
  $$do $b$ begin perform qz_save_question('00000000-0000-0000-0000-000000000c20', '2차원 문항', '{{가,나},{다,라}}'::text[], 1, null, '근거', '출처', 'manual'); raise exception '막히지 않고 통과됨'; end $b$ $$,
  '막힘%', 't_choices_1d: 2차원 배열 선택지는 「막힘」');
reset role;
insert into tap_out(line) select throws_ok(
  $$insert into qz_questions (contest_id, body, choices, correct_choice)
      values ('00000000-0000-0000-0000-000000000c20', '2차원 문항', '{{가,나},{다,라}}'::text[], 1)$$,
  '23514', null, 't_choices_1d: 관리자가 직접 넣어도 check 제약이 막음');

-- 3번: search_path
insert into tap_out(line) select is(
  (select string_agg(proname, ', ' order by proname) from pg_proc
    where pronamespace = 'public'::regnamespace and proname like 'qz\_%'
      and not ('search_path=public, pg_temp' = any (coalesce(proconfig, '{}')))),
  null, 't_search_path: 모든 qz_ 함수의 search_path가 public, pg_temp');

select string_agg(line, E'\n' order by n) || E'\n' || coalesce((select string_agg(f, E'\n') from finish() f), '') as tap
  from tap_out;
rollback;
