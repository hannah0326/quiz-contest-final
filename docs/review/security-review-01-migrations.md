<!-- 작성: 2026-12-10 15:08 KST -->
# 보안 리뷰 1: supabase/migrations 전체(001~006b)

- 검토자: 서브에이전트 `security-reviewer`(읽기 전용, Read·Grep·Glob, sonnet)
- 검토 시점: 커밋 dbe56c7(태그 `QUIZ_08_03`)
- 맡긴 일: 마이그레이션 8개의 호출자 확인, 정답·자료 노출, 바꿀 수 없는 값, 서버 시각, 실행 권한, 비밀 값 검토. 시험이 놓친 길 찾기
- 아래는 리뷰어 보고를 본 대화가 옮겨 적은 것임. 「본 대화 확인」 칸은 본 대화가 실제 DB에서 따로 확인한 결과임

## 요약

치명·높음 없음. 보통 1건, 낮음 5건. 모든 지적은 아직 고치지 않았고 사용자 결정을 기다림.

## 지적

| 번호 | 심각도 | 위치 | 내용 | 고칠 방법(리뷰어 제안) | 본 대화 확인 |
|---|---|---|---|---|---|
| 1 | 보통 | `005_attempts.sql` 212~248줄 `qz_attempts_lock` | 미제출 → 제출로 바뀌는 UPDATE에서 `score`·`is_late`를 검증하지 않음. INSERT(처음부터 제출된 행)와 DELETE(지우고 재응시)를 막는 트리거가 없음. 일반 사용자는 테이블 쓰기 권한이 없어 못 쓰고, 관리자·service_role 경로에만 해당. DESIGN 3.4, PRD F17·F29의 「관리자 포함」에 어긋남 | 제출로 바뀔 때 점수를 다시 계산해 비교하거나 제출 함수만 통과시키는 표시를 둠. INSERT는 미제출 행만 허용, DELETE는 막음 | 트리거가 `qz_attempts_lock:UPDATE` 하나뿐임을 확인함. 시험 06 준비 단계가 이 길(임의 점수로 UPDATE)을 쓰고 있음 |
| 2 | 낮음 | `004_questions.sql` 100줄, `001_tables.sql` 36줄 | 2차원 배열 `{{a,b},{c,d}}`가 「선택지 4개」 검사를 통과해 응시 화면에서 깨지는 승인 문항이 될 수 있음. 자기 대회에 한정 | `array_ndims(p_choices) = 1`을 함수와 check에 더함 | `cardinality('{{a,b},{c,d}}')` = 4 확인 |
| 3 | 낮음 | 모든 SECURITY DEFINER 함수 | `search_path = public`에 `pg_temp`가 마지막에 없음. 지금 경로(PostgREST)로는 임시 테이블을 만들 수 없어 방어를 한 겹 더하는 권고 | `set search_path = public, pg_temp` | 미확인(코드 읽기로 판단) |
| 4 | 낮음 | `005_attempts.sql` 157~169줄 | 답안 JSON에 같은 문항 uuid를 대소문자만 다르게 두 번 넣으면 PK 위반 원시 오류. 점수 조작은 안 됨, 「막힘」 형식이 아님 | 키를 소문자나 `::uuid`로 정규화해 중복 확인 | 미확인 |
| 5 | 낮음 | `005_attempts.sql` 190~207줄 | `qz_record_leave`를 제출 전에 얼마든지 불러 자기 이탈 횟수를 올릴 수 있음. 점수 영향 없음 | 필요하면 호출 간격 제한. 설계상 허용으로도 볼 수 있음 | 미확인 |
| 6 | 낮음 | `001_tables.sql`, `002_profiles.sql` 51~53줄 | TRUNCATE는 트리거를 건너뜀. 프로필 DELETE(또는 `auth.users` 삭제 cascade) 뒤 다른 역할로 다시 만들 수 있음. 모두 관리자 경로 | `qz_profiles` DELETE 잠금, TRUNCATE 문장 트리거 | 미확인 |

## 문제 없다고 확인한 것(리뷰어)

- 호출자 확인: 모든 쓰기 함수가 `auth.uid()`, 역할, 소유자를 확인함. RLS 읽기 정책이 DESIGN 3.2와 같음. 테이블 쓰기 권한은 모두 거둠
- 정답·자료 노출: `qz_get_attempt`, 비출제자 `qz_contest_view`, 순위표, 응시 목록에 `correct_choice` 없음. `qz_my_answers`는 종료 + 5분 뒤에만 정답. 제한 시간 안의 제출은 항상 공개 시각 전
- 바꿀 수 없는 값: 역할, 시작한 대회·문항·자료, 제출한 응시와 답안의 잠금 트리거 확인(1번 예외)
- 시간: 판단은 모두 DB `now()`. `started_at`, `submitted_at`을 인자로 받지 않음
- 실행 권한: 외부인이 부를 수 있는 `qz_` 함수는 `qz_leaderboard`, `qz_contest_view` 둘뿐. 도우미·트리거 함수는 모두 회수
  - 본 대화 확인: 실제 DB에서 `has_function_privilege('anon', …)`로 위 두 함수만 나옴
- 비밀 값: 이 단계의 코드에는 없음. 서버 액션·AI 코드가 생긴 뒤 다시 봐야 함

## 리뷰어가 미확인으로 남긴 것

- Supabase 대시보드 Authentication > Sign In / Providers의 **Anonymous sign-ins**가 꺼져 있는가. 켜져 있으면 로그인하지 않은 사람도 `authenticated` 역할을 받아 `qz_choose_role`을 부를 수 있음 → 사용자가 대시보드에서 확인
- 서버 코드의 `NEXT_PUBLIC_` 변수 → 과제 9~12 뒤 다시 리뷰

## 사용자 확인과 결정(2026-12-10 15:1x KST)

- Anonymous sign-ins: 사용자가 대시보드에서 **꺼져 있음**을 확인함
- 2·3·4번: 받아들여 고침
- 5번: 받아들이지 않음. 공고 2.2절 8번이 화면 이탈을 「기록만 하고 점수에 영향 없음」으로 정했고, 올릴 수 있는 것은 자기 응시의 횟수뿐임
- 6번: 받아들이지 않음. 관리자만 할 수 있는 일이고, 마감 뒤 DB 변경 금지(공고 3.2절 1번)로 관리함
- 1번: 고치기 전에 일반 사용자 경로와 채점 영향을 따로 확인하라고 함 → 본 대화가 확인함(증거 `docs/evidence/raw/E02-attempts-lock-repro.md`)
  - 일반 사용자 경로 없음: `authenticated`는 SELECT만, 직접 쓰기 3가지 모두 `42501`. 점수를 쓰는 함수는 점수를 인자로 받지 않음
  - 정상 제출·서버 채점에 영향 없음. 관리자 경로(점수 99로 제출 처리, 제출된 행 INSERT, 응시 DELETE)는 실제로 통과함
  - 코드 주석과 DESIGN F29의 「관리자 포함」과 어긋나므로 클로드 오류로 기록하고 고침

## 고친 결과(2026-12-10 15:4x KST)

- 1~4번을 `supabase/migrations/007_review_fixes.sql`로 고침. 시험 `supabase/tests/07_review_fixes.sql` 13개를 먼저 써서 11개가 실패하는 것을 보고 고침(증거 `docs/evidence/raw/E12-review-fixes-tdd.md`)
  - 1번: 제출로 바뀔 때 점수·지각·제출 시각을 서버가 다시 셈과 맞는지 확인, 응시 DELETE 막음, INSERT는 미제출만
  - 2번: 같은 문항 키가 대소문자만 달라 두 번 들어 있으면 「막힘」
  - 3번: 선택지는 1차원 배열만(함수 검사와 check 제약)
  - 4번: 모든 `qz_` 함수의 `search_path`를 `public, pg_temp`로
- 01~06 시험, vitest 모두 통과. 06은 준비 단계만 새 잠금에 맞게 고침

