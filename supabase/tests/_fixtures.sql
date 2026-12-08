-- 작성: 2026-12-09 04:27 KST
-- DB 시험 공통 머리말과 시험 데이터
-- 실행법: 이 파일 뒤에 시험 파일(NN_*.sql)을 이어 붙여 Supabase MCP의 SQL 실행으로 한 번에 보냄
--         시험 파일 끝의 rollback으로 아무것도 남지 않음
-- 결과: 마지막 select가 TAP 줄을 돌려줌. 'not ok'가 없고 마지막 줄에 실패 보고가 없으면 통과
--
-- 고정 id
--   출제자 A 00000000-0000-0000-0000-0000000000a1, 출제자 B ...a2
--   응시자 P ...b1, Q ...b2, R ...b3, S ...b4
--   진행 중 대회 C1(출제자 A) ...c1, 승인 문항 5개 ...d1~d5
--   응시자 Q의 C1 응시 ...e2(미제출, 문항 d1에 답 1개)

begin;
create extension if not exists pgtap with schema extensions;

-- 역할을 바꿔도 TAP 줄을 모을 수 있게 임시 표에 쌓음
create temp table tap_out (n serial primary key, line text);
grant all on tap_out to anon, authenticated;
grant usage on sequence tap_out_n_seq to anon, authenticated;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'setter-a@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'setter-b@example.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'player-p@example.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'player-q@example.test'),
  ('00000000-0000-0000-0000-0000000000b3', 'player-r@example.test'),
  ('00000000-0000-0000-0000-0000000000b4', 'player-s@example.test');

insert into qz_profiles (user_id, display_name, role) values
  ('00000000-0000-0000-0000-0000000000a1', '출제자A', 'setter'),
  ('00000000-0000-0000-0000-0000000000a2', '출제자B', 'setter'),
  ('00000000-0000-0000-0000-0000000000b1', '응시자P', 'player'),
  ('00000000-0000-0000-0000-0000000000b2', '응시자Q', 'player'),
  ('00000000-0000-0000-0000-0000000000b3', '응시자R', 'player'),
  ('00000000-0000-0000-0000-0000000000b4', '응시자S', 'player');

-- 시작 전 대회로 만들고 문항을 넣은 뒤, 시각을 진행 중으로 옮김(잠금 트리거는 옮기기 전 시각을 봄)
insert into qz_contests (id, setter_id, title, starts_at, ends_at) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1',
   '시험 대회', now() + interval '1 hour', now() + interval '2 hours');

insert into qz_contest_sources (contest_id, source_text) values
  ('00000000-0000-0000-0000-0000000000c1',
   '사과는 빨갛다. 바나나는 노랗다. 하늘은 파랗다. 풀은 초록색이다. 눈은 하얗다.');

insert into qz_questions
  (id, contest_id, body, choices, correct_choice, approved, criterion, evidence, evidence_source, origin) values
  ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c1',
   '사과의 색은?', array['빨강','노랑','파랑','초록'], 1, true, null, '사과는 빨갛다.', '시험 자료', 'manual'),
  ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000c1',
   '바나나의 색은?', array['빨강','노랑','파랑','초록'], 2, true, null, '바나나는 노랗다.', '시험 자료', 'manual'),
  ('00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000c1',
   '하늘의 색은?', array['빨강','노랑','파랑','초록'], 3, true, null, '하늘은 파랗다.', '시험 자료', 'manual'),
  ('00000000-0000-0000-0000-0000000000d4', '00000000-0000-0000-0000-0000000000c1',
   '풀의 색은?', array['빨강','노랑','파랑','초록'], 4, true, null, '풀은 초록색이다.', '시험 자료', 'manual'),
  ('00000000-0000-0000-0000-0000000000d5', '00000000-0000-0000-0000-0000000000c1',
   '눈의 색은?', array['하양','노랑','파랑','초록'], 1, true, null, '눈은 하얗다.', '시험 자료', 'manual');

update qz_contests
   set starts_at = now() - interval '1 minute', ends_at = now() + interval '1 hour'
 where id = '00000000-0000-0000-0000-0000000000c1';

insert into qz_attempts (id, contest_id, player_id, started_at) values
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000c1',
   '00000000-0000-0000-0000-0000000000b2', now());

insert into qz_responses (attempt_id, question_id, choice) values
  ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000d1', 1);
