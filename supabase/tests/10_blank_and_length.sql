-- 작성: 2026-12-12 23:52 KST
-- 최종 검토 E42의 1·5번: 탭·전각 빈칸·폭 0 문자로 승인 조건을 통과하지 못하게 함, 대회 이름 100자·이름 40자
-- _fixtures.sql 뒤에 이어 붙여 실행함. 정상 문항이 그대로 승인되는지도 함께 봄
select plan(25);

insert into qz_contests (id, setter_id, title, starts_at, ends_at) values
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000a1', '시작 전 대회', now() + interval '1 hour', now() + interval '2 hours');
insert into qz_contest_sources (contest_id, source_text) values
  ('00000000-0000-0000-0000-0000000000c2', E'사과는 빨갛다.\n바나나는\u00a0노랗다. 하늘은 파랗다.');
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000b8', 'new-8@example.test'),
  ('00000000-0000-0000-0000-0000000000b9', 'new-9@example.test');

-- 저장하고 승인까지 하는 짧은 이름(기본값은 정상 문항)
create function pg_temp.try_q(body text default '사과 색깔은?', c text[] default array['빨강','노랑','파랑','초록'],
  crit text default null, ev text default '사과는 빨갛다.', src text default '시험 자료') returns void language sql as $f$
  select public.qz_approve_question(public.qz_save_question('00000000-0000-0000-0000-0000000000c2', body, c, 1, crit, ev, src));
$f$;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';

-- 정상 문항은 그대로 승인됨
insert into tap_out(line) select lives_ok($$select pg_temp.try_q()$$, '정상 문항은 승인됨');
insert into tap_out(line) select lives_ok($$select pg_temp.try_q(body => '가장 빨간 것은?', crit => '2026년 자료 기준')$$, '판단 기준을 채운 최상급 문항은 승인됨');
insert into tap_out(line) select lives_ok($$select pg_temp.try_q(ev => E'\t바나나는 노랗다.\n')$$, '근거 앞뒤의 탭·줄바꿈과 자료의 끊지 않는 빈칸은 보통 빈칸과 같게 봄');
insert into tap_out(line) select lives_ok($$select pg_temp.try_q(ev => '다')$$, '근거 한 글자도 자료에 있으면 승인됨(사용자 결정)');
insert into tap_out(line) select lives_ok($$select pg_temp.try_q(c => array['New York','NewYork','new york','뉴욕'])$$, '띄어쓰기·대소문자가 다른 선택지는 서로 다른 것으로 봄');
insert into tap_out(line) select lives_ok($$select pg_temp.try_q(c => array['H₂O','H2O','１','1'])$$, '아래 첨자·전각 숫자는 보통 글자와 다른 것으로 봄');
insert into tap_out(line) select is((select choices[1] from qz_questions where body = '가장 빨간 것은?'), '빨강', '저장한 글은 바꾸지 않음');

-- 눈에 안 보이는 글자만 넣으면 빈칸으로 봄
insert into tap_out(line) select throws_like($$select pg_temp.try_q(body => '가장 큰 것은?', crit => E'\t')$$, '막힘%판단 기준%', '판단 기준이 탭뿐이면 막힘');
insert into tap_out(line) select throws_like($$select pg_temp.try_q(body => '가장 큰 것은?', crit => E'\u3000')$$, '막힘%판단 기준%', '판단 기준이 전각 빈칸뿐이면 막힘');
insert into tap_out(line) select throws_like($$select pg_temp.try_q(body => '가장 큰 것은?', crit => E'\u200b\u3164')$$, '막힘%판단 기준%', '판단 기준이 폭 0 문자·한글 채움 문자뿐이면 막힘');
insert into tap_out(line) select throws_like($$select pg_temp.try_q(body => normalize('가장 큰 것은?', NFD))$$, '막힘%판단 기준%', '자모를 분리한 「가장」도 최상급으로 봄');
insert into tap_out(line) select throws_like($$select pg_temp.try_q(body => E'가\u200b장 큰 것은?')$$, '막힘%판단 기준%', '폭 0 문자를 끼운 「가장」도 최상급으로 봄');
insert into tap_out(line) select throws_like($$select pg_temp.try_q(ev => E'\t')$$, '막힘%근거 문장%', '근거가 탭뿐이면 막힘');
insert into tap_out(line) select throws_like($$select pg_temp.try_q(src => E'\u00a0\t')$$, '막힘%출처%', '출처가 끊지 않는 빈칸·탭뿐이면 막힘');
insert into tap_out(line) select throws_like($$select pg_temp.try_q(c => array['빨강',E'빨강\t','파랑','초록'])$$, '막힘%서로 달라야%', '선택지가 탭만 다르면 막힘');
insert into tap_out(line) select throws_like($$select pg_temp.try_q(c => array['빨강',E'빨\u200b강','파랑','초록'])$$, '막힘%서로 달라야%', '선택지가 폭 0 문자만 다르면 막힘');
insert into tap_out(line) select throws_like($$select pg_temp.try_q(c => array['빨강',E'\u3000','파랑','초록'])$$, '막힘%빈 선택지%', '전각 빈칸뿐인 선택지는 막힘');
insert into tap_out(line) select throws_like($$select pg_temp.try_q(body => E'\t')$$, '막힘%본문%', '본문이 탭뿐이면 저장이 막힘');

-- 글자 수: 화면의 입력 제한(대회 이름 100자, 이름 40자)과 같음
insert into tap_out(line) select lives_ok($$select qz_create_contest(repeat('가', 100), now() + interval '1 hour', now() + interval '2 hours')$$, '대회 이름 100자는 됨');
insert into tap_out(line) select throws_like($$select qz_create_contest(repeat('가', 101), now() + interval '1 hour', now() + interval '2 hours')$$, '막힘%100자%', '대회 이름 101자는 막힘');
insert into tap_out(line) select throws_like($$select qz_create_contest(E'\t', now() + interval '1 hour', now() + interval '2 hours')$$, '막힘%', '대회 이름이 탭뿐이면 막힘');
insert into tap_out(line) select throws_like($$select qz_update_contest('00000000-0000-0000-0000-0000000000c2', repeat('가', 101), now() + interval '1 hour', now() + interval '2 hours')$$, '막힘%100자%', '대회를 고칠 때도 101자는 막힘');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b8';
insert into tap_out(line) select throws_like($$select qz_choose_role('player', repeat('나', 41))$$, '막힘%40자%', '이름 41자는 막힘');
insert into tap_out(line) select lives_ok($$select qz_choose_role('player', repeat('나', 40))$$, '이름 40자는 됨');
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b9';
insert into tap_out(line) select throws_like($$select qz_choose_role('player', E'\u3000')$$, '막힘%', '이름이 전각 빈칸뿐이면 막힘');

reset role;
select string_agg(line, E'\n' order by n) || E'\n' || coalesce((select string_agg(f, E'\n') from finish() f), '') as tap
  from tap_out;
rollback;
