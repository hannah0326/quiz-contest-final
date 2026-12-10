-- 작성: 2026-12-09 06:08 KST
-- 과제 8 시험: 내 답안(정답 공개 시각), 순위표, 응시 목록, 대회 화면 조회
-- _fixtures.sql 뒤에 이어 붙여 실행함

select plan(27);

-- 시험용 대회(관리자 권한으로 만듦). 자료와 문항을 넣은 뒤 시각을 옮김
--   c10: 1분 전에 끝남 → 정답 공개 전(종료 + 5분 전)
--   c11: 6분 전에 끝남 → 정답 공개 뒤
insert into qz_contests (id, setter_id, title, starts_at, ends_at) values
  ('00000000-0000-0000-0000-000000000c10', '00000000-0000-0000-0000-0000000000a1', '공개 전 대회', now() + interval '1 hour', now() + interval '2 hours'),
  ('00000000-0000-0000-0000-000000000c11', '00000000-0000-0000-0000-0000000000a1', '공개 뒤 대회', now() + interval '1 hour', now() + interval '2 hours');
insert into qz_contest_sources (contest_id, source_text) values
  ('00000000-0000-0000-0000-000000000c10', '공개 전 대회 자료'),
  ('00000000-0000-0000-0000-000000000c11', '공개 뒤 대회 자료');
insert into qz_questions (contest_id, body, choices, correct_choice, approved, evidence, evidence_source)
  select c.id, c.title || ' 문항 ' || g, array['가','나','다','라'], 1, true, '근거', '출처'
    from (values ('00000000-0000-0000-0000-000000000c10'::uuid, '공개 전 대회'),
                 ('00000000-0000-0000-0000-000000000c11'::uuid, '공개 뒤 대회')) as c(id, title),
         generate_series(1, 5) as g;
update qz_contests set starts_at = now() - interval '20 minutes', ends_at = now() - interval '1 minute'
 where id = '00000000-0000-0000-0000-000000000c10';
update qz_contests set starts_at = now() - interval '30 minutes', ends_at = now() - interval '6 minutes'
 where id = '00000000-0000-0000-0000-000000000c11';

-- 미제출 응시자 T(시험에서만 만듦)
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000b5', 'player-t@example.test');
insert into qz_profiles (user_id, display_name, role) values ('00000000-0000-0000-0000-0000000000b5', '응시자T', 'player');

-- c10 응시: P 3점 100.7초(이탈 2번), Q 3점 100.2초, R 2점 50초, S 지각, T 미제출
-- 응시 잠금(007)은 제출 시각을 서버 시각으로만, 점수·지각은 저장된 답안으로 센 값만 받음
-- 그래서 걸린 시간만큼 앞서 시작한 것으로 넣고, 답안을 먼저 넣은 뒤 now()로 제출 처리함(2026-12-10 고침)
insert into qz_attempts (id, contest_id, player_id, started_at, leave_count, question_order, choice_orders)
  select v.id, '00000000-0000-0000-0000-000000000c10', v.player, now() - v.ago, v.leaves,
         (select array_agg(id order by body) from qz_questions where contest_id = '00000000-0000-0000-0000-000000000c10'),
         (select jsonb_object_agg(id::text, '[1,2,3,4]'::jsonb) from qz_questions where contest_id = '00000000-0000-0000-0000-000000000c10')
    from (values ('00000000-0000-0000-0000-000000000e10'::uuid, '00000000-0000-0000-0000-0000000000b1'::uuid, interval '100.7 seconds', 2),
                 ('00000000-0000-0000-0000-000000000e11'::uuid, '00000000-0000-0000-0000-0000000000b2'::uuid, interval '100.2 seconds', 0),
                 ('00000000-0000-0000-0000-000000000e12'::uuid, '00000000-0000-0000-0000-0000000000b3'::uuid, interval '50 seconds', 0),
                 ('00000000-0000-0000-0000-000000000e13'::uuid, '00000000-0000-0000-0000-0000000000b4'::uuid, interval '400 seconds', 0),
                 ('00000000-0000-0000-0000-000000000e14'::uuid, '00000000-0000-0000-0000-0000000000b5'::uuid, interval '7 minutes', 0)) as v(id, player, ago, leaves);
-- 답안: 정답은 모두 1. P·Q는 앞 3문항, R은 앞 2문항만 정답(1)이고 나머지는 오답(2). S는 모두 정답이지만 지각이라 0점
insert into qz_responses (attempt_id, question_id, choice)
  select v.attempt_id, q.id, case when q.rn <= v.correct then 1 else 2 end
    from (select id, row_number() over (order by body) as rn
            from qz_questions where contest_id = '00000000-0000-0000-0000-000000000c10') as q,
         (values ('00000000-0000-0000-0000-000000000e10'::uuid, 3),
                 ('00000000-0000-0000-0000-000000000e11'::uuid, 3),
                 ('00000000-0000-0000-0000-000000000e12'::uuid, 2),
                 ('00000000-0000-0000-0000-000000000e13'::uuid, 5)) as v(attempt_id, correct);
update qz_attempts a set submitted_at = now(), score = v.score, is_late = v.late
  from (values ('00000000-0000-0000-0000-000000000e10'::uuid, 3, false),
               ('00000000-0000-0000-0000-000000000e11'::uuid, 3, false),
               ('00000000-0000-0000-0000-000000000e12'::uuid, 2, false),
               ('00000000-0000-0000-0000-000000000e13'::uuid, 0, true)) as v(id, score, late)
 where a.id = v.id;

-- c11 응시: P 모두 정답(1)으로 60초 만에 제출
insert into qz_attempts (id, contest_id, player_id, started_at, question_order, choice_orders)
  select '00000000-0000-0000-0000-000000000e15', '00000000-0000-0000-0000-000000000c11', '00000000-0000-0000-0000-0000000000b1',
         now() - interval '60 seconds', array_agg(id order by body), jsonb_object_agg(id::text, '[1,2,3,4]'::jsonb)
    from qz_questions where contest_id = '00000000-0000-0000-0000-000000000c11';
insert into qz_responses (attempt_id, question_id, choice)
  select '00000000-0000-0000-0000-000000000e15', id, 1 from qz_questions where contest_id = '00000000-0000-0000-0000-000000000c11';
update qz_attempts set submitted_at = now(), score = 5, is_late = false
 where id = '00000000-0000-0000-0000-000000000e15';

-- 응시자 P: 내 답안
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into tap_out(line) select is(
  (qz_my_answers('00000000-0000-0000-0000-000000000c10') ->> 'revealed')::boolean, false,
  't_answers_hidden: 종료 + 5분 전에는 revealed = false');
insert into tap_out(line) select is(
  (select count(*)::int from jsonb_array_elements(qz_my_answers('00000000-0000-0000-0000-000000000c10') -> 'rows') r
    where r -> 'correct_choice_text' <> 'null'::jsonb),
  0, 't_answers_hidden: 공개 전에는 정답이 모두 null');
insert into tap_out(line) select ok(
  qz_my_answers('00000000-0000-0000-0000-000000000c10')::text not like '%correct_choice"%'
  and qz_my_answers('00000000-0000-0000-0000-000000000c10')::text not like '%is_correct%',
  't_answers_hidden: 공개 전에는 정답 번호와 맞고 틀림도 없음');
insert into tap_out(line) select is(
  (qz_my_answers('00000000-0000-0000-0000-000000000c10') ->> 'score')::int, 3,
  '제출 뒤 바로 자기 점수를 봄');
insert into tap_out(line) select is(
  jsonb_array_length(qz_my_answers('00000000-0000-0000-0000-000000000c10') -> 'rows'), 5,
  '내 답안 행은 문항 수만큼');
insert into tap_out(line) select is(
  (select count(*)::int from jsonb_array_elements(qz_my_answers('00000000-0000-0000-0000-000000000c10') -> 'rows') r
    where r ->> 'my_choice_text' = '가'),
  3, '내가 고른 선택지 글이 맞게 나옴');
insert into tap_out(line) select is(
  (qz_my_answers('00000000-0000-0000-0000-000000000c11') ->> 'revealed')::boolean, true,
  't_answers_revealed: 종료 + 5분 뒤에는 revealed = true');
insert into tap_out(line) select is(
  (select count(*)::int from jsonb_array_elements(qz_my_answers('00000000-0000-0000-0000-000000000c11') -> 'rows') r
    where r ->> 'correct_choice_text' = '가'),
  5, 't_answers_revealed: 공개 뒤에는 정답이 채워짐');

-- 응시자 Q: c11에 응시가 없음 / 응시자 T: c10에 미제출
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
insert into tap_out(line) select throws_like(
  $$select qz_my_answers('00000000-0000-0000-0000-000000000c11')$$, '막힘%', 't_other_answers_blocked: 자기 응시가 없으면 막힘');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b5';
insert into tap_out(line) select throws_like(
  $$select qz_my_answers('00000000-0000-0000-0000-000000000c10')$$, '막힘%', '제출 전에는 내 답안을 못 봄');

-- 순위표
insert into tap_out(line) select is(
  (select count(*)::int from qz_leaderboard('00000000-0000-0000-0000-000000000c10')), 3,
  't_leaderboard: 제한 시간 안 제출만 3행(지각, 미제출 빠짐)');
insert into tap_out(line) select is(
  (select array_agg(rank::int order by rank, name) from qz_leaderboard('00000000-0000-0000-0000-000000000c10')),
  array[1, 1, 3], 't_leaderboard: 같은 점수·시간은 같은 순위, 다음은 건너뜀(1, 1, 3)');
insert into tap_out(line) select is(
  (select array_agg(elapsed order by rank, name) from qz_leaderboard('00000000-0000-0000-0000-000000000c10')),
  array[100, 100, 50], 't_leaderboard: 걸린 시간은 초, 소수점 아래 버림');
insert into tap_out(line) select ok(
  not exists (select 1 from qz_leaderboard('00000000-0000-0000-0000-000000000c10') where name in ('응시자S', '응시자T')),
  't_leaderboard: 지각 S와 미제출 T는 없음');
set local role anon;
insert into tap_out(line) select is(
  (select count(*)::int from qz_leaderboard('00000000-0000-0000-0000-000000000c10')), 3,
  't_leaderboard_anon: 외부인도 순위표를 봄');
insert into tap_out(line) select ok(
  (select string_agg(row_to_json(l)::text, '') from qz_leaderboard('00000000-0000-0000-0000-000000000c10') l) not like '%@%',
  't_leaderboard_anon: 반환에 이메일이 없음');
insert into tap_out(line) select is(
  (select array_agg(p.parameter_name::text order by p.ordinal_position) from information_schema.parameters p
    join information_schema.routines r on r.specific_name = p.specific_name
   where r.routine_name = 'qz_leaderboard' and p.parameter_mode = 'OUT'),
  array['rank', 'name', 'score', 'elapsed'], 't_leaderboard_anon: 반환 열은 순위, 이름, 점수, 걸린 시간뿐');

-- 응시 목록
insert into tap_out(line) select throws_ok(
  $$select * from qz_attempt_list('00000000-0000-0000-0000-000000000c10')$$, '42501', null,
  't_attempt_list: 외부인은 응시 목록 함수를 못 부름');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
insert into tap_out(line) select is(
  (select leave_count from qz_attempt_list('00000000-0000-0000-0000-000000000c10') where name = '응시자P'), 2,
  't_attempt_list: 출제자 A는 응시마다 이탈 횟수를 봄');
insert into tap_out(line) select is(
  (select count(*)::int from qz_attempt_list('00000000-0000-0000-0000-000000000c10')), 5,
  't_attempt_list: 지각·미제출 포함 응시 5개를 모두 봄');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a2';
insert into tap_out(line) select throws_like(
  $$select * from qz_attempt_list('00000000-0000-0000-0000-000000000c10')$$, '막힘%', 't_attempt_list: 다른 출제자 B는 막힘');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into tap_out(line) select throws_like(
  $$select * from qz_attempt_list('00000000-0000-0000-0000-000000000c10')$$, '막힘%', 't_attempt_list: 응시자 P는 막힘');

-- 대회 화면 조회
insert into tap_out(line) select ok(
  qz_contest_view('00000000-0000-0000-0000-000000000c10')::text not like '%correct_choice%'
  and qz_contest_view('00000000-0000-0000-0000-000000000c10')::text not like '%source_text%'
  and qz_contest_view('00000000-0000-0000-0000-000000000c10') ->> 'title' = '공개 전 대회',
  't_contest_view: 응시자에게는 제목은 주고 정답과 자료는 주지 않음');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
insert into tap_out(line) select ok(
  qz_contest_view('00000000-0000-0000-0000-000000000c10') ->> 'source_text' = '공개 전 대회 자료'
  and jsonb_array_length(qz_contest_view('00000000-0000-0000-0000-000000000c10') -> 'questions') = 5
  and (qz_contest_view('00000000-0000-0000-0000-000000000c10') -> 'questions' -> 0 ->> 'correct_choice') = '1',
  't_contest_view: 출제자 본인에게는 자료와 정답 포함 문항 전체를 줌');

-- 외부인: 대회 화면은 보되 자료와 정답은 받지 않음(공고: 외부인도 대회 목록·대회 화면·순위표)
-- auth.uid()는 역할이 아니라 request.jwt.claim.sub를 읽으므로, 외부인 흉내는 sub도 비워야 함
-- (실제 외부인 요청은 공개 키 JWT라 sub가 없음)
set local role anon;
set local request.jwt.claim.sub = '';
insert into tap_out(line) select is(
  qz_contest_view('00000000-0000-0000-0000-000000000c10') ->> 'title', '공개 전 대회',
  't_contest_view_anon: 외부인도 대회 화면을 봄');
insert into tap_out(line) select ok(
  qz_contest_view('00000000-0000-0000-0000-000000000c10')::text not like '%correct_choice%'
  and qz_contest_view('00000000-0000-0000-0000-000000000c10')::text not like '%source_text%'
  and qz_contest_view('00000000-0000-0000-0000-000000000c10')::text not like '%공개 전 대회 자료%'
  and not (qz_contest_view('00000000-0000-0000-0000-000000000c10') ? 'questions'),
  't_contest_view_anon: 외부인에게는 자료, 문항, 정답이 없음');
insert into tap_out(line) select is(
  (qz_contest_view('00000000-0000-0000-0000-000000000c10') ->> 'is_owner')::boolean, false,
  't_contest_view_anon: 외부인은 is_owner = false');

select string_agg(line, E'\n' order by n) || E'\n' || coalesce((select string_agg(f, E'\n') from finish() f), '') as tap
  from tap_out;
rollback;
