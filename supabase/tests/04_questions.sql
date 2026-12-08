-- 작성: 2026-12-09 05:50 KST
-- 과제 6 시험: 문항 저장·승인·승인 취소·삭제, 승인 조건, 시작 뒤 잠금, 승인 문항이 있을 때 자료 잠금
-- _fixtures.sql 뒤에 이어 붙여 실행함(시드 대회 c1은 이미 진행 중, 승인 문항 d1~d5)

select plan(29);

-- 시험용 대회(관리자 권한으로 만듦)
--   c2: 출제자 A, 시작 전, 자료 있음(줄바꿈과 두 칸 공백 포함)
--   c3: 출제자 A, 시작 전, 자료 없음
--   c4: 출제자 A, 초안 1개를 넣은 뒤 진행 중으로 옮김
insert into qz_contests (id, setter_id, title, starts_at, ends_at) values
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000a1', '시작 전 대회', now() + interval '1 hour', now() + interval '2 hours'),
  ('00000000-0000-0000-0000-0000000000c3', '00000000-0000-0000-0000-0000000000a1', '자료 없는 대회', now() + interval '1 hour', now() + interval '2 hours'),
  ('00000000-0000-0000-0000-0000000000c4', '00000000-0000-0000-0000-0000000000a1', '초안 있는 진행 중 대회', now() + interval '1 hour', now() + interval '2 hours');
insert into qz_contest_sources (contest_id, source_text) values
  ('00000000-0000-0000-0000-0000000000c2', E'사과는 빨갛다.\n바나나는  노랗다. 하늘은 파랗다.'),
  ('00000000-0000-0000-0000-0000000000c4', '눈은 하얗다.');
insert into qz_questions (id, contest_id, body, choices, correct_choice, evidence, evidence_source) values
  ('00000000-0000-0000-0000-0000000000d6', '00000000-0000-0000-0000-0000000000c4', '눈의 색은?', array['하양','노랑','파랑','초록'], 1, '눈은 하얗다.', '시험 자료');
update qz_contests set starts_at = now() - interval '1 minute', ends_at = now() + interval '1 hour'
 where id = '00000000-0000-0000-0000-0000000000c4';

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';

-- 정상 초안 저장과 승인
insert into tap_out(line) select lives_ok(
  $$select qz_save_question('00000000-0000-0000-0000-0000000000c2', '사과 색깔은?', array['빨강','노랑','파랑','초록'], 1,
    null, '사과는 빨갛다.', '시험 자료')$$,
  '출제자는 시작 전 자기 대회에 문항 초안을 저장함');
insert into tap_out(line) select is((select approved from qz_questions where body = '사과 색깔은?'), false, '저장한 문항은 초안');
insert into tap_out(line) select lives_ok(
  $$select qz_approve_question((select id from qz_questions where body = '사과 색깔은?'))$$,
  '조건을 지킨 초안은 승인됨');
insert into tap_out(line) select is((select approved from qz_questions where body = '사과 색깔은?'), true, '승인 뒤 approved = true');
insert into tap_out(line) select throws_like(
  $$select qz_approve_question((select id from qz_questions where body = '사과 색깔은?'))$$,
  '막힘%', '이미 승인한 문항을 다시 승인하면 막힘');

-- 최상급 표현과 판단 기준
insert into tap_out(line) select lives_ok(
  $$select qz_save_question('00000000-0000-0000-0000-0000000000c2', '가장 빨간 과일은?', array['사과','바나나','하늘','풀'], 1,
    '  ', '사과는 빨갛다.', '시험 자료')$$,
  '최상급 문항도 초안으로는 저장됨');
insert into tap_out(line) select throws_like(
  $$select qz_approve_question((select id from qz_questions where body = '가장 빨간 과일은?'))$$,
  '막힘%', '본문에 「가장」이 있고 판단 기준이 비면 막힘');
insert into tap_out(line) select lives_ok(
  $$select qz_approve_question(qz_save_question('00000000-0000-0000-0000-0000000000c2', '가장 빨간 것은?', array['사과','바나나','하늘','풀'], 1,
    '자료에서 빨갛다고 한 것', '사과는 빨갛다.', '시험 자료'))$$,
  '판단 기준을 채우면 최상급 문항도 승인됨');
insert into tap_out(line) select throws_like(
  $$select qz_approve_question(qz_save_question('00000000-0000-0000-0000-0000000000c2', '빨간 과일은?', array['사과','최초의 과일','하늘','풀'], 1,
    null, '사과는 빨갛다.', '시험 자료'))$$,
  '막힘%', 't_superlative_in_choice: 선택지에만 「최초」가 있어도 판단 기준이 비면 막힘');

-- 근거 문장과 출처
insert into tap_out(line) select throws_like(
  $$select qz_approve_question(qz_save_question('00000000-0000-0000-0000-0000000000c2', '포도의 색은?', array['보라','노랑','파랑','초록'], 1,
    null, '포도는 보라색이다.', '시험 자료'))$$,
  '막힘%', '근거가 자료에 없으면 막힘');
insert into tap_out(line) select throws_like(
  $$select qz_approve_question(qz_save_question('00000000-0000-0000-0000-0000000000c2', '사과는 무슨 색?', array['빨강','노랑','파랑','초록'], 1,
    null, '   ', '시험 자료'))$$,
  '막힘%', '근거가 빈칸이면 막힘');
insert into tap_out(line) select lives_ok(
  $$select qz_approve_question(qz_save_question('00000000-0000-0000-0000-0000000000c2', '바나나의 색은?', array['빨강','노랑','파랑','초록'], 2,
    null, ' 빨갛다. 바나나는 노랗다. ', '시험 자료'))$$,
  't_evidence_whitespace: 자료의 줄바꿈·두 칸 공백과 근거의 한 칸 공백은 같게 봄');
insert into tap_out(line) select throws_like(
  $$select qz_approve_question(qz_save_question('00000000-0000-0000-0000-0000000000c2', '하늘의 색은?', array['빨강','노랑','파랑','초록'], 3,
    null, '하늘은 파랗다.', ' '))$$,
  '막힘%', '출처가 빈칸이면 막힘');

-- 선택지
insert into tap_out(line) select throws_like(
  $$select qz_approve_question(qz_save_question('00000000-0000-0000-0000-0000000000c2', '사과는 어떤 색인가?', array['서울',' 서울 ','빨강','초록'], 3,
    null, '사과는 빨갛다.', '시험 자료'))$$,
  '막힘%', '선택지 둘이 공백만 다르면 막힘');
insert into tap_out(line) select throws_like(
  $$select qz_approve_question(qz_save_question('00000000-0000-0000-0000-0000000000c2', '사과 색은?', array['빨강','','파랑','초록'], 1,
    null, '사과는 빨갛다.', '시험 자료'))$$,
  '막힘%', '빈 선택지는 막힘');

-- 자료가 없는 대회
insert into tap_out(line) select throws_like(
  $$select qz_approve_question(qz_save_question('00000000-0000-0000-0000-0000000000c3', '자료 없는 문항', array['빨강','노랑','파랑','초록'], 1,
    null, '사과는 빨갛다.', '시험 자료'))$$,
  '막힘%', 't_approve_without_source: 자료가 없는 대회의 문항은 승인 못 함');

-- 승인 문항이 있으면 자료를 못 바꿈
insert into tap_out(line) select throws_like(
  $$select qz_save_source('00000000-0000-0000-0000-0000000000c2', '하늘은 파랗다.')$$,
  '막힘%', 't_source_locked_by_approval: 승인 문항이 있으면 자료 변경이 막힘');
reset role;
insert into tap_out(line) select throws_like(
  $$update qz_contest_sources set source_text = '하늘은 파랗다.' where contest_id = '00000000-0000-0000-0000-0000000000c2'$$,
  '막힘%', 'postgres로도 승인 문항이 있는 대회의 자료는 못 바꿈');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
insert into tap_out(line) select lives_ok(
  $$select qz_unapprove_question(id) from qz_questions
     where contest_id = '00000000-0000-0000-0000-0000000000c2' and approved$$,
  '출제자는 시작 전 승인을 취소함');
insert into tap_out(line) select lives_ok(
  $$select qz_save_source('00000000-0000-0000-0000-0000000000c2', '하늘은 파랗다.')$$,
  '승인을 모두 취소하면 자료를 바꿀 수 있음');
insert into tap_out(line) select lives_ok(
  $$select qz_delete_question((select id from qz_questions where body = '가장 빨간 과일은?'))$$,
  '출제자는 시작 전 초안을 지움');

-- 출제자 B는 A의 대회에 못 넣고 못 승인함
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a2';
insert into tap_out(line) select throws_like(
  $$select qz_save_question('00000000-0000-0000-0000-0000000000c2', '가로챈 문항', array['가','나','다','라'], 1,
    null, '하늘은 파랗다.', '시험 자료')$$,
  '막힘%', '출제자 B는 A의 대회에 문항을 못 넣음');
insert into tap_out(line) select throws_like(
  $$select qz_approve_question((select id from qz_questions where body = '사과 색깔은?' and contest_id = '00000000-0000-0000-0000-0000000000c2'))$$,
  '막힘%', '출제자 B는 A의 문항을 못 승인함');

-- 시작한 대회에서는 저장·승인·승인 취소·삭제 모두 막힘
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
insert into tap_out(line) select throws_like(
  $$select qz_save_question('00000000-0000-0000-0000-0000000000c1', '늦은 문항', array['가','나','다','라'], 1,
    null, '사과는 빨갛다.', '시험 자료')$$,
  '막힘%', '시작한 대회에는 문항을 못 넣음');
insert into tap_out(line) select throws_like(
  $$select qz_approve_question('00000000-0000-0000-0000-0000000000d6')$$,
  '막힘%', '시작한 대회의 초안은 승인 못 함');
insert into tap_out(line) select throws_like(
  $$select qz_unapprove_question('00000000-0000-0000-0000-0000000000d1')$$,
  '막힘%', '시작한 대회의 승인은 취소 못 함');
insert into tap_out(line) select throws_like(
  $$select qz_delete_question('00000000-0000-0000-0000-0000000000d1')$$,
  '막힘%', '시작한 대회의 문항은 못 지움');

-- 외부인은 부를 수 없고, 관리자 권한으로도 시작한 대회의 문항은 못 바꿈
set local role anon;
insert into tap_out(line) select throws_ok(
  $$select qz_approve_question('00000000-0000-0000-0000-0000000000d6')$$,
  '42501', null, '외부인은 승인 함수를 못 부름');
reset role;
insert into tap_out(line) select throws_like(
  $$update qz_questions set correct_choice = 2 where id = '00000000-0000-0000-0000-0000000000d1'$$,
  '막힘%', 'postgres로도 시작한 대회의 정답은 못 고침');

select string_agg(line, E'\n' order by n) || E'\n' || coalesce((select string_agg(f, E'\n') from finish() f), '') as tap
  from tap_out;
rollback;
