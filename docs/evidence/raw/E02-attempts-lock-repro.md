<!-- 작성: 2026-12-10 15:16 KST -->
# E02 응시 잠금 트리거 허점 재현(고치기 전)

- 실행: 2026-12-10 15:16 KST, Supabase MCP `execute_sql`, 프로젝트 `quiz-contest`
- 상태: 커밋 dbe56c7(태그 `QUIZ_08_03`), 마이그레이션 001~006b 적용
- `begin … rollback` 안에서 실행해 DB에 남지 않음. 같은 재현을 15:0x에 한 번, 이 기록 때 한 번 더 실행했고 결과가 같음
- 발견: 서브에이전트 `security-reviewer`의 지적 1번(`docs/review/security-review-01-migrations.md`)

## 결과 원문(MCP 응답 그대로)

```json
[{"n":1,"경로":"관리자","시도":"답안 0개인 미제출 응시를 제출로 바꾸며 점수 99","결과":"통과: score=99"},
 {"n":2,"경로":"관리자","시도":"처음부터 제출된 응시(점수 5) INSERT","결과":"통과"},
 {"n":3,"경로":"관리자","시도":"제출한 응시 DELETE(재응시 가능해짐)","결과":"통과: 남은 행 0"},
 {"n":4,"경로":"응시자 본인","시도":"자기 응시 점수 UPDATE","결과":"막힘: 42501 permission denied for table qz_attempts"},
 {"n":5,"경로":"응시자 본인","시도":"제출된 응시 INSERT","결과":"막힘: 42501 permission denied for table qz_attempts"},
 {"n":6,"경로":"응시자 본인","시도":"자기 응시 DELETE","결과":"막힘: 42501 permission denied for table qz_attempts"}]
```

## 함께 확인한 사실

- 테이블 권한: `authenticated`는 `qz_attempts`, `qz_responses`에 SELECT만, `anon`은 없음
- `qz_attempts`의 트리거는 `qz_attempts_lock`(UPDATE) 하나뿐
- `pg_graphql` 확장 없음
- 점수를 쓰는 함수는 `qz_submit_attempt`뿐이고, 점수는 함수 안에서 `correct_choice`로 셈(인자는 `attempt_id`, 답안)

## 해석

- 일반 사용자(publishable 키)는 쓸 수 없음 → 채점의 허점 점검에는 영향 없음
- 관리자 경로(대시보드, MCP, secret 키)로는 점수 조작, 제출된 행 삽입, 응시 삭제 후 재응시가 됨 → `005_attempts.sql` 212줄 주석의 「누구도(관리자 포함)」, DESIGN F29와 어긋남(클로드 오류)
- 시험 06의 준비 단계가 이 허점으로 데이터를 만들고 있어 시험이 잡지 못함

## 실행한 SQL
## 실행한 SQL

```sql
begin;
create temp table out (n serial, 경로 text, 시도 text, 결과 text);
grant all on out to authenticated; grant usage on sequence out_n_seq to authenticated;
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'setter-a@example.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'player-p@example.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'player-q@example.test');
insert into qz_profiles (user_id, display_name, role) values
  ('00000000-0000-0000-0000-0000000000a1', '출제자A', 'setter'),
  ('00000000-0000-0000-0000-0000000000b1', '응시자P', 'player'),
  ('00000000-0000-0000-0000-0000000000b2', '응시자Q', 'player');
insert into qz_contests (id, setter_id, title, starts_at, ends_at) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1', '재현 대회', now() + interval '1 hour', now() + interval '2 hours');
update qz_contests set starts_at = now() - interval '1 minute', ends_at = now() + interval '1 hour'
 where id = '00000000-0000-0000-0000-0000000000c1';
insert into qz_attempts (id, contest_id, player_id, started_at) values
  ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1', now());
-- 관리자(postgres) 경로
do $$ begin
  update qz_attempts set submitted_at = now(), score = 99, is_late = false where id = '00000000-0000-0000-0000-0000000000e1';
  insert into out(경로, 시도, 결과) select '관리자', '답안 0개인 미제출 응시를 제출로 바꾸며 점수 99', '통과: score=' || score from qz_attempts where id = '00000000-0000-0000-0000-0000000000e1';
exception when others then insert into out(경로, 시도, 결과) values ('관리자', '미제출→제출 점수 99', '막힘: ' || sqlerrm); end $$;
do $$ begin
  insert into qz_attempts (id, contest_id, player_id, started_at, submitted_at, score)
    values ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b2', now(), now(), 5);
  insert into out(경로, 시도, 결과) values ('관리자', '처음부터 제출된 응시(점수 5) INSERT', '통과');
exception when others then insert into out(경로, 시도, 결과) values ('관리자', '제출된 응시 INSERT', '막힘: ' || sqlerrm); end $$;
do $$ begin
  delete from qz_attempts where id = '00000000-0000-0000-0000-0000000000e1';
  insert into out(경로, 시도, 결과) values ('관리자', '제출한 응시 DELETE(재응시 가능해짐)', '통과: 남은 행 ' || (select count(*) from qz_attempts where id = '00000000-0000-0000-0000-0000000000e1'));
exception when others then insert into out(경로, 시도, 결과) values ('관리자', '응시 DELETE', '막힘: ' || sqlerrm); end $$;
-- 일반 사용자(응시자 Q 본인) 경로
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b2';
do $$ begin
  update qz_attempts set score = 99 where player_id = '00000000-0000-0000-0000-0000000000b2';
  insert into out(경로, 시도, 결과) values ('응시자 본인', '자기 응시 점수 UPDATE', '통과');
exception when others then insert into out(경로, 시도, 결과) values ('응시자 본인', '자기 응시 점수 UPDATE', '막힘: ' || sqlstate || ' ' || sqlerrm); end $$;
do $$ begin
  insert into qz_attempts (contest_id, player_id, submitted_at, score) values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b2', now(), 5);
  insert into out(경로, 시도, 결과) values ('응시자 본인', '제출된 응시 INSERT', '통과');
exception when others then insert into out(경로, 시도, 결과) values ('응시자 본인', '제출된 응시 INSERT', '막힘: ' || sqlstate || ' ' || sqlerrm); end $$;
do $$ begin
  delete from qz_attempts where player_id = '00000000-0000-0000-0000-0000000000b2';
  insert into out(경로, 시도, 결과) values ('응시자 본인', '자기 응시 DELETE', '통과');
exception when others then insert into out(경로, 시도, 결과) values ('응시자 본인', '자기 응시 DELETE', '막힘: ' || sqlstate || ' ' || sqlerrm); end $$;
reset role;
select n, 경로, 시도, 결과 from out order by n;
rollback;
```
