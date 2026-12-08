-- 작성: 2026-12-09 06:10 KST
-- 과제 7 시험: 응시 시작·조회·제출·화면 이탈 기록과 응시·답안 잠금
-- _fixtures.sql 뒤에 이어 붙여 실행함(시드 대회 c1은 진행 중, 승인 문항 d1~d5, 응시자 Q는 미제출 응시 e2)

select plan(37);

-- 응시를 막아야 하는 대회(관리자 권한으로 만듦). 문항을 넣은 뒤 시각을 옮김
--   c5: 승인 문항 21개, 진행 중 / c6: 승인 문항 4개, 진행 중 / c7: 승인 5개, 이미 끝남 / c8: 승인 5개, 시작 전
insert into qz_contests (id, setter_id, title, starts_at, ends_at) values
  ('00000000-0000-0000-0000-0000000000c5', '00000000-0000-0000-0000-0000000000a1', '문항 21개 대회', now() + interval '1 hour', now() + interval '2 hours'),
  ('00000000-0000-0000-0000-0000000000c6', '00000000-0000-0000-0000-0000000000a1', '문항 4개 대회', now() + interval '1 hour', now() + interval '2 hours'),
  ('00000000-0000-0000-0000-0000000000c7', '00000000-0000-0000-0000-0000000000a1', '끝난 대회', now() + interval '1 hour', now() + interval '2 hours'),
  ('00000000-0000-0000-0000-0000000000c8', '00000000-0000-0000-0000-0000000000a1', '시작 전 대회', now() + interval '1 hour', now() + interval '2 hours');
insert into qz_questions (contest_id, body, choices, correct_choice, approved, evidence, evidence_source)
  select c.id, c.title || ' 문항 ' || g, array['가','나','다','라'], 1, true, '근거', '출처'
    from (values ('00000000-0000-0000-0000-0000000000c5'::uuid, '문항 21개 대회', 21),
                 ('00000000-0000-0000-0000-0000000000c6'::uuid, '문항 4개 대회', 4),
                 ('00000000-0000-0000-0000-0000000000c7'::uuid, '끝난 대회', 5),
                 ('00000000-0000-0000-0000-0000000000c8'::uuid, '시작 전 대회', 5)) as c(id, title, n),
         generate_series(1, c.n) as g;
update qz_contests set starts_at = now() - interval '1 minute', ends_at = now() + interval '1 hour'
 where id in ('00000000-0000-0000-0000-0000000000c5', '00000000-0000-0000-0000-0000000000c6');
update qz_contests set starts_at = now() - interval '2 hours', ends_at = now() - interval '1 hour'
 where id = '00000000-0000-0000-0000-0000000000c7';

-- 응시자 R의 지각 응시: 6분 전에 시작한 것으로 넣음
insert into qz_attempts (id, contest_id, player_id, started_at, question_order, choice_orders)
  select '00000000-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b3',
         now() - interval '6 minutes', array_agg(id order by id), jsonb_object_agg(id::text, '[1,2,3,4]'::jsonb)
    from qz_questions where contest_id = '00000000-0000-0000-0000-0000000000c1' and approved;

-- c9: 이미 끝난 대회(1분 전 종료). 응시자 P가 종료 3분 전에 시작한 응시 e4(시작 뒤 3분이라 제한 시간 안)
insert into qz_contests (id, setter_id, title, starts_at, ends_at) values
  ('00000000-0000-0000-0000-0000000000c9', '00000000-0000-0000-0000-0000000000a1', '방금 끝난 대회', now() + interval '1 hour', now() + interval '2 hours');
insert into qz_questions (contest_id, body, choices, correct_choice, approved, evidence, evidence_source)
  select '00000000-0000-0000-0000-0000000000c9', '방금 끝난 대회 문항 ' || g, array['가','나','다','라'], 2, true, '근거', '출처'
    from generate_series(1, 5) as g;
update qz_contests set starts_at = now() - interval '10 minutes', ends_at = now() - interval '1 minute'
 where id = '00000000-0000-0000-0000-0000000000c9';
insert into qz_attempts (id, contest_id, player_id, started_at, question_order, choice_orders)
  select '00000000-0000-0000-0000-0000000000e4', '00000000-0000-0000-0000-0000000000c9', '00000000-0000-0000-0000-0000000000b1',
         now() - interval '3 minutes', array_agg(id order by id), jsonb_object_agg(id::text, '[1,2,3,4]'::jsonb)
    from qz_questions where contest_id = '00000000-0000-0000-0000-0000000000c9';

-- 응시자가 정답을 읽을 수 없으므로 제출할 답안을 미리 만들어 둠
create temp table tmp_answers (name text primary key, answers jsonb);
grant select on tmp_answers to authenticated;
insert into tmp_answers
  select '3개 맞음', jsonb_object_agg(id::text, case when rn <= 3 then correct_choice else correct_choice % 4 + 1 end)
    from (select id, correct_choice, row_number() over (order by id) as rn from qz_questions
           where contest_id = '00000000-0000-0000-0000-0000000000c1' and approved) q;
insert into tmp_answers
  select '모두 맞음', jsonb_object_agg(id::text, correct_choice) from qz_questions
   where contest_id = '00000000-0000-0000-0000-0000000000c1' and approved;
insert into tmp_answers
  select '종료 뒤 모두 맞음', jsonb_object_agg(id::text, correct_choice) from qz_questions
   where contest_id = '00000000-0000-0000-0000-0000000000c9';
insert into tmp_answers values
  ('선택지 5', jsonb_build_object('00000000-0000-0000-0000-0000000000d1', 5)),
  ('다른 대회 문항', (select jsonb_build_object(id::text, 1) from qz_questions
                       where contest_id = '00000000-0000-0000-0000-0000000000c5' limit 1));

set local role authenticated;

-- 응시자 P: 시작
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into tap_out(line) select lives_ok(
  $$select qz_start_attempt('00000000-0000-0000-0000-0000000000c1')$$, '응시자는 진행 중 대회에 응시를 시작함');
insert into tap_out(line) select is(
  (select cardinality(question_order) from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'),
  5, '응시의 문항 순서 길이 = 승인 문항 수');
insert into tap_out(line) select is(
  (select started_at from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1'
      and player_id = '00000000-0000-0000-0000-0000000000b1'),
  now(), '시작 시각은 서버 시각(DB의 now())으로 정함. 함수에 시각 입력이 없음');
insert into tap_out(line) select is(
  (select count(*)::int from qz_attempts a, jsonb_each(a.choice_orders) e
    where a.contest_id = '00000000-0000-0000-0000-0000000000c1' and a.player_id = '00000000-0000-0000-0000-0000000000b1'
      and (select array_agg(x::int order by x::int) from jsonb_array_elements_text(e.value) x) = array[1,2,3,4]),
  5, '문항마다 선택지 순서가 1~4를 한 번씩 담음');
insert into tap_out(line) select throws_like(
  $$select qz_start_attempt('00000000-0000-0000-0000-0000000000c1')$$, '막힘%', 't_start_twice: 다시 시작하면 막힘');
insert into tap_out(line) select is(
  (select count(*)::int from qz_my_attempt('00000000-0000-0000-0000-0000000000c1') where submitted_at is null),
  1, 'qz_my_attempt는 이어 풀 응시를 돌려줌');

-- 문항 조회: 정답이 없고, 문항 5개, 선택지 4개씩
insert into tap_out(line) select ok(
  qz_get_attempt((select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'))::text not like '%correct%',
  '응시 조회 결과에 정답이 없음');
insert into tap_out(line) select is(
  jsonb_array_length(qz_get_attempt((select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1')) -> 'questions'),
  5, '응시 조회의 문항 수가 맞음');
insert into tap_out(line) select is(
  (select count(*)::int from jsonb_array_elements(
     qz_get_attempt((select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1')) -> 'questions') q
    where jsonb_array_length(q -> 'choices') = 4),
  5, '각 문항의 선택지는 4개');

-- 화면 이탈 기록
insert into tap_out(line) select lives_ok(
  $$select qz_record_leave((select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'))$$,
  '화면 이탈을 기록함');
insert into tap_out(line) select is(
  qz_record_leave((select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1')),
  2, '두 번째 기록은 2를 돌려줌');

-- 응시자 Q는 P의 응시를 못 건드림
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
insert into tap_out(line) select throws_like(
  $$select qz_get_attempt((select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'))$$,
  '막힘%', 't_other_attempt_blocked: 남의 응시를 못 봄');
insert into tap_out(line) select throws_like(
  $$select qz_submit_attempt((select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'), '{}')$$,
  '막힘%', 't_other_attempt_blocked: 남의 응시를 못 제출함');
insert into tap_out(line) select throws_like(
  $$select qz_record_leave((select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'))$$,
  '막힘%', 't_other_attempt_blocked: 남의 응시에 이탈을 기록 못 함');

-- 응시자 P: 정상 제출(5개 중 3개 맞음)
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into tap_out(line) select is(
  qz_submit_attempt((select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'),
                    (select answers from tmp_answers where name = '3개 맞음')),
  '{"status": "제출", "score": 3}'::jsonb, '제한 시간 안 제출은 「제출」이고 점수는 맞힌 수');
insert into tap_out(line) select ok(
  (select submitted_at is not null and not is_late from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'),
  '제출 시각이 채워지고 지각이 아님');
insert into tap_out(line) select throws_like(
  $$select qz_submit_attempt((select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'),
                             (select answers from tmp_answers where name = '모두 맞음'))$$,
  '막힘%', 't_submit_twice: 다시 제출하면 막힘');
insert into tap_out(line) select is(
  (select score from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'), 3, 't_submit_twice: 점수는 그대로');
insert into tap_out(line) select throws_like(
  $$select qz_record_leave((select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'))$$,
  '막힘%', '제출 뒤에는 이탈 기록이 막힘');
insert into tap_out(line) select throws_ok(
  $$update qz_attempts set score = 99$$, '42501', null, '응시자가 점수를 직접 고치면 막힘');

-- 대회 종료 시각이 지나도 개인 제한 시간 5분 안이면 정상 제출(공고 2.2절 5번)
insert into tap_out(line) select is(
  qz_submit_attempt('00000000-0000-0000-0000-0000000000e4', (select answers from tmp_answers where name = '종료 뒤 모두 맞음')),
  '{"status": "제출", "score": 5}'::jsonb, '대회가 끝났어도 시작 뒤 5분 안 제출은 「제출」이고 점수를 셈');

-- 응시자 R: 지각 제출
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b3';
insert into tap_out(line) select is(
  jsonb_array_length(qz_get_attempt('00000000-0000-0000-0000-0000000000e3') -> 'questions'),
  5, '제한 시간이 지나도 응시 조회는 문항을 돌려줌');
insert into tap_out(line) select is(
  qz_submit_attempt('00000000-0000-0000-0000-0000000000e3', (select answers from tmp_answers where name = '모두 맞음')),
  '{"status": "지각", "score": 0}'::jsonb, '제한 시간 뒤 제출은 「지각」이고 0점');
insert into tap_out(line) select ok(
  (select is_late from qz_attempts where id = '00000000-0000-0000-0000-0000000000e3'), '지각 응시는 is_late = true');

-- 응시자 S: 잘못된 답안, 빈 답안
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b4';
insert into tap_out(line) select lives_ok(
  $$select qz_start_attempt('00000000-0000-0000-0000-0000000000c1')$$, '응시자 S도 시작함');
insert into tap_out(line) select throws_like(
  $$select qz_submit_attempt((select id from qz_attempts where player_id = '00000000-0000-0000-0000-0000000000b4'),
                             (select answers from tmp_answers where name = '선택지 5'))$$,
  '막힘%', 't_submit_bad_choice: 선택지 5는 막힘');
insert into tap_out(line) select throws_like(
  $$select qz_submit_attempt((select id from qz_attempts where player_id = '00000000-0000-0000-0000-0000000000b4'),
                             (select answers from tmp_answers where name = '다른 대회 문항'))$$,
  '막힘%', 't_submit_bad_choice: 다른 대회 문항은 막힘');
insert into tap_out(line) select is(
  qz_submit_attempt((select id from qz_attempts where player_id = '00000000-0000-0000-0000-0000000000b4'), '{}'),
  '{"status": "제출", "score": 0}'::jsonb, 't_submit_empty: 빈 답안은 「제출」, 0점');

-- 시작할 수 없는 대회
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into tap_out(line) select throws_like(
  $$select qz_start_attempt('00000000-0000-0000-0000-0000000000c8')$$, '막힘%', '시작 전 대회는 응시 못 함');
insert into tap_out(line) select throws_like(
  $$select qz_start_attempt('00000000-0000-0000-0000-0000000000c7')$$, '막힘%', '끝난 대회는 응시 못 함');
insert into tap_out(line) select throws_like(
  $$select qz_start_attempt('00000000-0000-0000-0000-0000000000c6')$$, '막힘%', '승인 문항 4개 대회는 응시 못 함');
insert into tap_out(line) select throws_like(
  $$select qz_start_attempt('00000000-0000-0000-0000-0000000000c5')$$, '막힘%', '승인 문항 21개 대회는 응시 못 함');

-- 출제자와 외부인
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
insert into tap_out(line) select throws_like(
  $$select qz_start_attempt('00000000-0000-0000-0000-0000000000c1')$$, '막힘%', 't_setter_cannot_start: 출제자는 자기 대회에 응시 못 함');
set local role anon;
insert into tap_out(line) select throws_ok(
  $$select qz_start_attempt('00000000-0000-0000-0000-0000000000c1')$$, '42501', null, 't_anon_cannot_start: 외부인은 응시 함수를 못 부름');

-- 관리자 권한으로도 제출한 응시의 점수·시각과 답안은 못 바꿈(트리거)
reset role;
insert into tap_out(line) select throws_like(
  $$update qz_attempts set score = 99 where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1'$$,
  '막힘%', 'postgres로도 점수는 못 고침');
insert into tap_out(line) select throws_like(
  $$update qz_attempts set started_at = now() - interval '1 minute' where player_id = '00000000-0000-0000-0000-0000000000b2'$$,
  '막힘%', 'postgres로도 시작 시각은 못 고침');
insert into tap_out(line) select throws_like(
  $$update qz_responses set choice = 1 where attempt_id = (select id from qz_attempts where contest_id = '00000000-0000-0000-0000-0000000000c1' and player_id = '00000000-0000-0000-0000-0000000000b1')$$,
  '막힘%', 'postgres로도 제출한 답안은 못 고침');

select string_agg(line, E'\n' order by n) || E'\n' || coalesce((select string_agg(f, E'\n') from finish() f), '') as tap
  from tap_out;
rollback;
