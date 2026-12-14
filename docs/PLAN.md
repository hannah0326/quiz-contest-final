<!-- 작성: 2026-12-08 03:34 KST -->

# 퀴즈 대회 웹 앱 구현 계획

> **에이전트 작업자에게:** 이 계획은 과제별로 superpowers:subagent-driven-development(추천) 또는 superpowers:executing-plans로 실행함. 단계는 체크박스(`- [ ]`)로 진행을 표시함.

**목표:** 공고 2장의 규칙을 서버와 DB 양쪽에서 지키는 퀴즈 대회 앱을 Next.js·Supabase로 만들어 Vercel에 배포함

**구조:** 규칙 판단은 모두 Postgres 함수(`security definer`)와 트리거에 두고, 테이블은 RLS로 기본 차단함. Next.js는 로그인한 사용자의 세션으로 그 함수를 부르고 화면을 만듦. secret 키는 쓰지 않음

**기술:** Next.js(App Router, `proxy.ts`), TypeScript, `@supabase/ssr`, `@supabase/supabase-js`, Supabase(Postgres, Auth, pgTAP), OpenRouter, Vitest, Playwright

**명세:** `docs/PRD.md`(요구 F1~F32, N1~N7), `docs/DESIGN.md`(설계). 이 계획은 두 문서를 근거로 함. 실행자는 셋을 함께 읽음

## 전체 제약

- 모든 새 파일 첫 줄에 작성 시각 주석: `// 작성: YYYY-MM-DD HH:mm KST`(SQL은 `-- 작성: ...`, MD·HTML은 `<!-- 작성: ... -->`)
- 코드 주석, 커밋 메시지, 화면 문구는 한국어(식별자 제외)
- 테이블 이름 `qz_` 접두어. 공고 2.7.3항의 테이블·열 이름을 그대로 씀
- 환경 변수: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `NEXT_PUBLIC_SUBMITTER`, `NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA`. 뒤에 더함: `SITE_URL`(2026-12-11 보안 리뷰 2·3, 36bf6a2·13a97f0, 14-1)
- 브라우저 코드에서 `OPENROUTER_API_KEY`를 읽지 않음. secret 키는 어디에도 두지 않음. `.env*`는 열거나 출력하지 않음
- DB가 막을 때 오류 메시지는 `막힘: 까닭` 형식(`raise exception '막힘: ...'`)
- `result` 표지의 글은 「제출」, 「지각」, 「막힘」, 「실패」 가운데 하나로 시작함
- 제한 시간 5분, 대회 길이 6분 이상 24시간 이하, 승인 문항 5~20개, 정답 공개 시각 = `ends_at + interval '5 minutes'`
- 최상급 표현: `가장`, `최초`, `최고`, `제일`, `최대`, `최소`
- 시각 입력은 한국 시각(`+09:00`)으로 읽고, 판단은 DB의 `now()`로 함
- 커밋은 사용자가 커밋하라고 할 때 함(프로젝트 `CLAUDE.md`). 각 과제의 「커밋」 단계는 사용자에게 커밋할지 묻는 단계임
- 클로드의 결과가 틀린 것을 찾으면, 고치기 전 상태를 먼저 커밋하고 증거(명령 출력 원문, 캡처)를 남긴 뒤 고침(공고 1.2)

## 시험 방법

- **DB 규칙:** pgTAP 시험 파일 `supabase/tests/*.sql`. 파일마다 `begin; ... rollback;`이라 데이터가 남지 않음. Supabase MCP의 SQL 실행으로 개발 프로젝트에서 돌림. 기대 결과: 마지막 `finish()` 출력에 `not ok`가 없음
- 사용자 흉내: `set local role authenticated; set local request.jwt.claim.sub = '<uuid>';`, 외부인은 `set local role anon; set local request.jwt.claim.sub = '';`(`auth.uid()`는 역할이 아니라 sub를 읽으므로 sub도 비워야 함)
- 시험 데이터: `postgres` 권한으로 `auth.users`, `qz_*`에 직접 넣음. 시작한 대회가 필요하면 시작 전 대회와 문항을 넣은 뒤 `starts_at`, `ends_at`을 과거로 옮김(트리거는 **옮기기 전** 시각을 보므로 허용됨). 지각 응시는 `started_at = now() - interval '6 minutes'`로 바로 넣음
- 공통 시험 데이터는 `supabase/tests/_fixtures.sql`의 함수 `qz_test_seed()`로 만듦(과제 3)
- **순수 함수:** Vitest(`npm test`)
- **화면:** Playwright 시험은 `docs/TEST-PLAN.md`에서 정함(이 계획의 과제 14 뒤)

## 중점 검토 사항

명세가 암시하지만 과제의 시험이 놓치기 쉬운 입력. 각 줄의 시험은 맡은 과제에 넣어 둠.

1. **응시 중 같은 단추를 두 번 누름(제출 두 번, 응시 시작 두 번)**: 두 번째는 「막힘」, 점수·제출 시각은 처음 값 그대로 → 과제 7 `t_submit_twice`, `t_start_twice`
2. **자기 대회에 응시하려는 출제자, 응시 시작을 부른 외부인**: 막힘 → 과제 7 `t_setter_cannot_start`, `t_anon_cannot_start`
3. **남의 응시 id로 문항 조회·제출·이탈 기록**: 막힘, 정답 열이 응답에 없음 → 과제 7 `t_other_attempt_blocked`
4. **답을 하나도 고르지 않고 제출, 섞기 전 번호 범위 밖(0, 5)의 답**: 빈 제출은 0점으로 접수, 범위 밖은 막힘 → 과제 7 `t_submit_empty`, `t_submit_bad_choice`
5. **근거 문장 앞뒤 공백·줄바꿈 차이, 최상급이 선택지에만 있음**: 공백 정리 뒤 비교, 선택지의 최상급도 기준을 요구함 → 과제 6 `t_evidence_whitespace`, `t_superlative_in_choice`

---

### 과제 0: 바깥 준비 (사용자가 직접 함)

클로드는 대시보드에 값을 넣지 않음. 사용자가 하고 끝났다고 알려 주면 다음으로 감.

- [x] **0-1.** Supabase에 이 과제 전용 새 프로젝트를 만듦
- [x] **0-2.** Authentication → Providers에서 GitHub를 켬(깃허브 OAuth 앱의 Client ID·Secret은 사용자가 입력). Email 공급자와 그 안의 「Confirm email」은 켜 둠. **「Allow new users to sign up」도 켜 둠**(끄면 깃허브 첫 로그인까지 막힘, DESIGN 6절)
- [x] **0-3.** 이 저장소의 클로드 설정에 Supabase MCP를 이 프로젝트로 연결함
- [x] **0-4.** 저장소 맨 위 `.env`에(`.env.local`은 만들지 않음. 값이 겹치면 `.env.local`이 이김) `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `NEXT_PUBLIC_SUBMITTER`를 넣음
- [x] **0-5.** 확인: 클로드가 Supabase MCP로 테이블 목록을 불러 빈 목록이 나옴 (019b14b, QUIZ_00_04)

### 과제 1: Next.js 뼈대와 화면 아래쪽 표시

**파일:**
- 만듦: `package.json` 등(create-next-app, TypeScript, App Router, `src/` 쓰지 않음), `.gitignore`에 `.env*` 확인
- 만듦: `lib/footer.ts`, `app/layout.tsx`의 `<footer>`, `vitest.config.ts`
- 시험: `tests/unit/footer.test.ts`

**인터페이스:**
- 만듦: `shortSha(sha: string | undefined): string` → 앞 7자리, 없으면 `'local'`

- [x] **1-1.** 시험 작성: `shortSha('0123456789abcdef') === '0123456'`, `shortSha(undefined) === 'local'`, `shortSha('') === 'local'`
- [x] **1-2.** `npm test` → 실패 확인(`shortSha` 없음)
- [x] **1-3.** `lib/footer.ts` 구현. `app/layout.tsx`의 `<footer>`에 `<span data-testid="build-sha">{shortSha(process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA)}</span>`와 `<span data-testid="submitter">{process.env.NEXT_PUBLIC_SUBMITTER}</span>`를 나란히 둠
- [x] **1-4.** `npm test` 통과, `npm run build` 성공
- [x] **1-5.** 커밋(사용자에게 물음): `feat: Next.js 뼈대와 커밋 번호·제출자 표시` (9f0728f, QUIZ_01_01)

### 과제 2: 한국 시각 입력 해석

**파일:** 만듦 `lib/kst.ts`, 시험 `tests/unit/kst.test.ts`

**인터페이스:**
- 만듦: `parseKstInput(value: string): string | null` → ISO 8601 UTC 문자열, 형식이 틀리면 `null`

- [x] **2-1.** 시험 작성
  - `parseKstInput('2026-12-15T09:00') === '2026-12-15T00:00:00.000Z'`
  - `parseKstInput('2026-12-15T09:00:00+09:00') === '2026-12-15T00:00:00.000Z'`
  - `parseKstInput('2026-12-15T00:00:00Z') === '2026-12-15T00:00:00.000Z'`
  - `parseKstInput('') === null`, `parseKstInput('내일') === null`
- [x] **2-2.** 실행해 실패 확인
- [x] **2-3.** 구현: 오프셋(`Z`, `±hh:mm`)이 없으면 `+09:00`을 붙여 `Date`로 읽음. 서버의 시간대 설정에 기대지 않음
- [x] **2-4.** `npm test` 통과
- [x] **2-5.** 커밋: `feat: 시각 칸을 한국 시각으로 해석` (89ee183, QUIZ_02_01)

### 과제 3: 테이블, 제약, RLS, 권한

**파일:**
- 만듦: `supabase/migrations/001_tables.sql`
- 만듦: `supabase/tests/_fixtures.sql`, `supabase/tests/01_tables_rls.sql`

**인터페이스:**
- 만듦: DESIGN 3.1절의 테이블 6개(`qz_profiles`, `qz_contests`, `qz_contest_sources`, `qz_questions`, `qz_attempts`, `qz_responses`)와 열, 제약
  - `qz_profiles.role` check (`'setter'`, `'player'`)
  - `qz_contests` check (`ends_at - starts_at between interval '6 minutes' and interval '24 hours'`)
  - `qz_questions.choices` check (`array_length(choices, 1) = 4`), `correct_choice between 1 and 4`
  - `qz_attempts` unique (`contest_id`, `player_id`), `leave_count int not null default 0`, `is_late boolean not null default false`
  - `qz_responses` PK (`attempt_id`, `question_id`), `choice between 1 and 4`
- 만듦: `qz_test_seed()` → 시험용 사용자 4명(출제자 A·B, 응시자 P·Q, id 고정)과 출제자 A의 진행 중 대회 1개(승인 문항 5개, 자료 포함)를 넣음. 고정 id는 파일 맨 위 주석에 적음

- [x] **3-1.** 시험 작성 `01_tables_rls.sql`
  - 모든 `qz_` 테이블의 RLS가 켜짐(`tests_rls_enabled`)
  - `anon`: `qz_contests` 읽기 가능, 나머지 5개 테이블 읽기는 `42501` 또는 빈 결과
  - `authenticated`(응시자 P): `qz_questions`, `qz_contest_sources` 읽기 빈 결과, 남의 `qz_attempts`·`qz_responses` 빈 결과
  - `authenticated`: 6개 테이블 모두 INSERT·UPDATE·DELETE가 `42501`(테이블 권한 없음)
  - 출제자 A: 자기 대회의 `qz_questions`, `qz_contest_sources`는 읽힘, 출제자 B는 빈 결과
- [x] **3-2.** Supabase MCP로 시험 실행 → 실패(테이블 없음)
- [x] **3-3.** `001_tables.sql` 작성. RLS 켜기, DESIGN 3.2절 읽기 정책만 만들기, `anon`·`authenticated`의 테이블 권한을 모두 거둔 뒤 필요한 `select`만 다시 줌. Supabase MCP의 마이그레이션 적용으로 반영
- [x] **3-4.** 시험 다시 실행 → 모두 `ok`
- [x] **3-5.** 커밋: `feat: 퀴즈 테이블과 RLS 기본 차단` (ffb09ea, QUIZ_03_01)

### 과제 4: 역할 선택과 역할 잠금

**파일:** 만듦 `supabase/migrations/002_profiles.sql`, 시험 `supabase/tests/02_profiles.sql`

**인터페이스:**
- 만듦: `qz_choose_role(p_role text, p_display_name text) returns void`
- 만듦: 트리거 `qz_profiles_lock` → `role` 변경을 항상 막음
- 만듦: 함수 공통 규칙(이후 모든 마이그레이션에 적용): `security definer`, `set search_path = public`, 만든 뒤 `revoke execute ... from public, anon`, `grant execute ... to authenticated`

- [x] **4-1.** 시험 작성
  - 프로필 없는 사용자가 `qz_choose_role('player', '응시자X')` → 행 1개, `role = 'player'`
  - 같은 사용자가 다시 부름 → `막힘%`
  - `p_role = 'admin'` → `막힘%`, 빈 이름 → `막힘%`
  - `postgres`로 `update qz_profiles set role = 'setter'` → 트리거 오류
  - `anon`이 부름 → `42501`
- [x] **4-2.** 실행해 실패 확인
- [x] **4-3.** 구현 후 적용
- [x] **4-4.** 시험 통과
- [x] **4-5.** 커밋: `feat: 역할은 한 번만 정하고 바꿀 수 없게 함` (aeaa789, QUIZ_04_01)

### 과제 5: 대회 개최, 자료, 시작 뒤 잠금

**파일:** 만듦 `supabase/migrations/003_contests.sql`, 시험 `supabase/tests/03_contests.sql`

**인터페이스:**
- 만듦: `qz_create_contest(p_title text, p_starts_at timestamptz, p_ends_at timestamptz) returns uuid`
- 만듦: `qz_update_contest(p_id uuid, p_title text, p_starts_at timestamptz, p_ends_at timestamptz) returns void`
- 만듦: `qz_save_source(p_contest_id uuid, p_source_text text) returns void` → `qz_contest_sources`에 넣거나 고침
- 만듦: 트리거 `qz_contests_lock`(OLD.`starts_at <= now()`면 고침·삭제 막음), `qz_sources_lock`(대회가 시작했으면 막음)

- [x] **5-1.** 시험 작성
  - 출제자: 지금+1시간 시작, 길이 6분 → id 반환. 길이 5분 59초 → `막힘%`. 24시간 1초 → `막힘%`. 과거 시작 → `막힘%`. 빈 제목 → `막힘%`
  - 응시자가 개최 → `막힘%`
  - 출제자 B가 A의 대회를 고침·자료 저장 → `막힘%`
  - 시작한 대회(시드)의 시각 고침·자료 저장 → `막힘%`
- [x] **5-2.** 실행해 실패 확인
- [x] **5-3.** 구현 후 적용
- [x] **5-4.** 시험 통과(과제 3·4 시험도 다시 통과)
- [x] **5-5.** 커밋: `feat: 대회 개최와 시작 뒤 잠금` (91aae13, QUIZ_05_01)

### 과제 6: 문항 저장과 승인 규칙

**파일:** 만듦 `supabase/migrations/004_questions.sql`, 시험 `supabase/tests/04_questions.sql`

**인터페이스:**
- 만듦: `qz_save_question(p_contest_id uuid, p_body text, p_choices text[], p_correct int, p_criterion text, p_evidence text, p_evidence_source text, p_origin text default 'manual') returns uuid` → 초안으로 저장
- 만듦: `qz_approve_question(p_id uuid) returns void`
- 만듦: `qz_unapprove_question(p_id uuid) returns void`, `qz_delete_question(p_id uuid) returns void`
- 만듦: `qz_check_question(p_id uuid) returns text` → 통과하면 `null`, 아니면 첫 위반 까닭(승인 함수가 씀, 화면에서도 미리 보여 줄 수 있음)
- 만듦: 트리거 `qz_questions_lock` → 대회가 시작했으면 넣기·고치기·지우기 막음
- 고침: 트리거 `qz_sources_lock`(과제 5) → 승인한 문항이 있으면 자료 내용 변경·삭제도 막음(과제 5에서 찾은 허점, 커밋 91aae13)
- 근거 비교 규칙: `regexp_replace(trim(x), '\s+', ' ', 'g')`로 자료와 근거를 둘 다 정리한 뒤 `position(근거 in 자료) > 0`
- 최상급 검사 대상: 본문과 선택지 4개

- [x] **6-1.** 시험 작성
  - 정상 초안 승인 → `approved = true`
  - 본문에 「가장」, 기준 비어 있음 → `막힘%`. 기준 채우면 승인됨
  - `t_superlative_in_choice`: 선택지에만 「최초」, 기준 비어 있음 → `막힘%`
  - 근거가 자료에 없음 → `막힘%`. 근거 빈칸 → `막힘%`
  - `t_approve_without_source`: 자료를 저장하지 않은 대회의 문항 승인 → `막힘%`
  - `t_source_locked_by_approval`: 승인 문항이 있는 대회의 `qz_save_source`(다른 내용) → `막힘%`, `postgres`로 바꿔도 `막힘%`. 승인을 취소하면 저장됨
  - `t_evidence_whitespace`: 자료에는 줄바꿈과 두 칸 공백, 근거에는 한 칸 → 승인됨
  - 출처 빈칸 → `막힘%`
  - 선택지 둘이 공백만 다름(`'서울'`, `' 서울 '`) → `막힘%`. 빈 선택지 → `막힘%`
  - 이미 승인한 문항을 다시 승인 → `막힘%`
  - 출제자 B가 A의 대회에 저장·승인 → `막힘%`
  - 시작한 대회에서 저장·승인·승인 취소·삭제 → `막힘%`
- [x] **6-2.** 실행해 실패 확인
- [x] **6-3.** 구현 후 적용
- [x] **6-4.** 시험 통과
- [x] **6-5.** 커밋: `feat: 문항 초안 저장과 승인 규칙` (4e890b9, QUIZ_06_01)

### 과제 7: 응시 시작, 문항 조회, 제출, 화면 이탈

**파일:** 만듦 `supabase/migrations/005_attempts.sql`, 시험 `supabase/tests/05_attempts.sql`

**인터페이스:**
- 만듦: `qz_start_attempt(p_contest_id uuid) returns uuid` → 새 응시 id. 문항 순서와 문항별 선택지 순서를 무작위로 저장
- 만듦: `qz_my_attempt(p_contest_id uuid) returns table(attempt_id uuid, started_at timestamptz, submitted_at timestamptz, is_late boolean)` → 대회 화면이 「응시 시작」과 「이어 풀기」를 고르는 데 씀
- 만듦: `qz_get_attempt(p_attempt_id uuid) returns jsonb`
  ```
  { "attempt_id", "started_at", "deadline", "submitted_at", "leave_count",
    "questions": [ { "question_id", "body",
                     "choices": [ { "choice": 섞기 전 번호, "text" } x4 ] } ] }
  ```
  배열 순서가 보여 줄 순서임. `correct_choice`는 넣지 않음. 제한 시간이 지나도 돌려줌
- 만듦: `qz_submit_attempt(p_attempt_id uuid, p_answers jsonb) returns jsonb` → 입력 `{"<question_id>": 섞기 전 번호}`, 반환 `{"status": "제출" | "지각", "score": int}`
- 만듦: `qz_record_leave(p_attempt_id uuid) returns int` → 새 횟수
- 만듦: 트리거 `qz_attempts_lock` → `started_at`, `contest_id`, `player_id` 변경 막음, `submitted_at`은 null에서 값으로 한 번만, `score`는 `submitted_at`을 정하는 같은 변경에서만
- 만듦: 트리거 `qz_responses_lock` → 응시가 제출된 뒤에는 넣기·고치기·지우기 막음

- [x] **7-1.** 시험 작성
  - 응시자 P가 진행 중 대회에 시작 → id 반환, `question_order` 길이 = 승인 문항 수
  - `t_start_twice`: 다시 시작 → `막힘%`
  - 시작 전 대회, 끝난 대회, 승인 문항 4개 대회, 21개 대회 → `막힘%`(21개는 `postgres`로 직접 넣어 만듦)
  - `t_setter_cannot_start`: 출제자 A가 자기 대회에 시작 → `막힘%`
  - `t_anon_cannot_start`: `anon`이 부름 → `42501`
  - `qz_get_attempt` 결과 JSON 문자열에 `correct_choice`가 없음, 문항 수 맞음, 각 문항 선택지 4개
  - `t_other_attempt_blocked`: 응시자 Q가 P의 응시로 `qz_get_attempt`, `qz_submit_attempt`, `qz_record_leave` → `막힘%`
  - 정상 제출 → `status = '제출'`, `score` = 맞힌 수, `submitted_at` 채워짐
  - 지각 응시(시작 6분 전으로 넣음) 제출 → `status = '지각'`, `score = 0`, `is_late = true`. 지각 응시도 `qz_get_attempt`가 문항을 돌려줌
  - `t_submit_twice`: 다시 제출 → `막힘%`, 점수와 `submitted_at` 그대로
  - `t_submit_empty`: `'{}'` 제출 → `status = '제출'`, `score = 0`
  - `t_submit_bad_choice`: 선택지 5 또는 다른 대회 문항 id → `막힘%`
  - `qz_record_leave` 두 번 → 2. 제출 뒤 부르면 `막힘%`
  - 응시자가 `update qz_attempts set score = 99` → `42501`
- [x] **7-2.** 실행해 실패 확인
- [x] **7-3.** 구현 후 적용. 섞기는 `order by random()`으로 함
- [x] **7-4.** 시험 통과(앞 시험도 모두 다시 통과)
- [x] **7-5.** 커밋: `feat: 응시 시작·제출·화면 이탈 기록` (93ea6fd, QUIZ_07_01)

### 과제 8: 내 답안, 순위표, 응시 목록

**파일:** 만듦 `supabase/migrations/006_results.sql`, 시험 `supabase/tests/06_results.sql`

**인터페이스:**
- 만듦: `qz_my_answers(p_contest_id uuid) returns jsonb`
  ```
  { "score", "submitted_at", "is_late", "revealed": bool,
    "rows": [ { "question_id", "body", "my_choice_text", "correct_choice_text": 공개 전 null } ] }
  ```
- 만듦: `qz_leaderboard(p_contest_id uuid) returns table(rank bigint, name text, score int, elapsed int)` → `anon`에도 실행 권한
- 만듦: `qz_attempt_list(p_contest_id uuid) returns table(name text, started_at timestamptz, submitted_at timestamptz, is_late boolean, leave_count int)`
- 만듦: `qz_contest_view(p_contest_id uuid) returns jsonb` → 대회 화면용. `anon`에도 실행 권한. 누구에게나(외부인 포함) `id, title, starts_at, ends_at, setter_name`. 출제자 본인에게만 `source_text`와 문항 전체(정답 포함)

- [x] **8-1.** 시험 작성
  - 공개 전 `qz_my_answers`: `revealed = false`, 모든 행의 `correct_choice_text`가 null
  - 대회를 `ends_at < now() - 5분`으로 옮긴 뒤: `revealed = true`, 정답이 채워짐
  - 다른 응시자 Q가 부르면 자기 응시가 없으므로 null 또는 `막힘%`
  - 순위표: 응시 4개(P 3점 100초, Q 3점 100초, R 2점 50초, S 지각) → 행 3개, 순위 `1, 1, 3`, 지각 없음, 미제출 없음
  - 순위표를 `anon`으로 부름 → 성공. 반환 열에 이메일 없음
  - `qz_attempt_list`: 출제자 A → 행이 있고 `leave_count` 맞음. 출제자 B, 응시자 P, `anon` → `막힘%` 또는 `42501`
  - `qz_contest_view`를 응시자 P로 부름 → JSON에 `correct_choice`, `source_text` 없음
  - `qz_contest_view`를 `anon`(sub 비움)으로 부름 → 제목은 있고 `correct_choice`, `source_text`, `questions` 없음, `is_owner = false`
- [x] **8-2.** 실행해 실패 확인
- [x] **8-3.** 구현 후 적용. 걸린 시간은 `floor(extract(epoch from submitted_at - started_at))::int`, 순위는 `rank() over (order by score desc, elapsed asc)`
- [x] **8-4.** 시험 통과
- [x] **8-5.** 커밋: `feat: 내 답안·순위표·응시 목록` (71a3e88, QUIZ_08_01)

### 과제 9: Supabase 연결, 로그인, 역할 선택 화면

**파일:**
- 만듦: `lib/supabase/server.ts`, `lib/supabase/browser.ts`, `proxy.ts`
- 만듦: `app/login/page.tsx`, `app/auth/callback/route.ts`, `app/onboarding/page.tsx`, `app/actions/auth.ts`
- 수정: `app/page.tsx`(로그인 칸)

**인터페이스:**
- 만듦: `createClient(): Promise<SupabaseClient>`(`lib/supabase/server.ts`, `@supabase/ssr`의 `createServerClient`, 쿠키 `getAll`/`setAll`)
- 만듦: `getMe(): Promise<{ id: string; role: 'setter' | 'player' | null; name: string | null } | null>`(`lib/supabase/server.ts`)
- `proxy.ts`: 세션 새로 고침. 로그인했는데 역할이 없으면 `/onboarding`으로 보냄. 공식 문서대로 쿠키와 캐시 헤더를 응답에 복사함
- 서버 액션: `signInWithPassword(form)`, `signInWithGithub()`(돌아올 주소 = 요청한 사이트 주소 + `/auth/callback`), `signOut()`, `chooseRole(form)`

- [x] **9-1.** `npm run dev`로 띄우고 `/`와 `/login`에 표지 `login-email`, `login-password`, `login-submit`, `login-github`이 보이는지 공고 2.6.11항 점검 코드로 확인
- [x] **9-2.** 채점용과 별개인 시험용 계정(대시보드에서 직접 만듦)으로 로그인 → `logout` 보임. 역할 없는 계정은 `/onboarding`으로 감
- [x] **9-3.** `login-github` 누름 → `github.com` 인증 화면으로 감(Playwright MCP로 확인하고 대화 화면 남김) (2026-12-11 체크하며 적음: Playwright MCP가 아니라 앱 안 브라우저로 github.com 이동만 확인함. 사용자가 깃허브 로그인을 끝까지 해 봄(E13). 배포 앱 Playwright 시험은 과제 14)
- [x] **9-4.** 브라우저 번들에 `OPENROUTER_API_KEY`가 없는지 `npm run build` 뒤 `.next/static` 검색으로 확인 (2026-12-11 체크하며 적음: 키 값은 읽지 않고 변수 이름(OPENROUTER, sb_secret, service_role)으로 검색해 0건)
- [x] **9-5.** 커밋: `feat: 깃허브·이메일 로그인과 역할 선택` (bf95b9d 고치기 전 → a637b05 고침, QUIZ_09_02)

### 과제 10: 첫 화면 대회 목록과 대회 개최 화면

**파일:** 수정 `app/page.tsx`, 만듦 `app/contests/new/page.tsx`, `app/actions/contests.ts`

**인터페이스:**
- 서버 액션 `createContest(form) → { result: string; id?: string }`: `parseKstInput`(과제 2)로 바꾼 뒤 `qz_create_contest` 호출. DB 오류 메시지를 그대로 `result`에 보여 줌
- 목록은 `qz_contests`를 `starts_at` 내림차순으로 **제한 없이** 읽음. 각 항목에 `contest-link`, 상태(시작 전/진행 중/끝남)

- [x] **10-1.** 표지 확인: `/`에 `contest-link`, 출제자에게 `contest-new`. `/contests/new`에 `contest-title`, `contest-starts`(`type="datetime-local"`), `contest-ends`, `contest-save`, `result`
- [x] **10-2.** 시각 칸에 `2026-12-15T09:00`을 넣고 저장 → 대회 화면에 「2026-12-15 09:00」(한국 시각)으로 보임
- [x] **10-3.** 길이 5분 → `result`가 「막힘」으로 시작함
- [x] **10-4.** 커밋: `feat: 대회 목록과 개최 화면` (024df22. 태그 QUIZ_10_01은 다음 기록 커밋 c86aed3)

### 과제 11: 대회 화면(출제자): 자료, 문항, 초안 카드, 응시 목록

**파일:** 만듦 `app/contests/[id]/page.tsx`, `app/contests/[id]/SetterPanel.tsx`, `app/contests/[id]/attempts/page.tsx`, `app/actions/questions.ts`

**인터페이스:**
- 서버 액션 `saveSource`, `saveQuestion`, `approveQuestion`, `unapproveQuestion`, `deleteQuestion` → 모두 `{ result: string }`, DB 함수(과제 5·6) 호출
- 대회 화면 데이터는 `qz_contest_view`(과제 8)로만 읽음
- 화면 순서: 자료 칸(`source-text`, `source-save`)을 문항 칸보다 위에 둠. 채점 프로그램은 문항 전에 자료를 넣고 `source-save`를 누름(공고 2.6.10, 12/4판). 저장 결과는 `result`에 보임
- 승인 문항이 있을 때 자료 저장 → `result`가 「막힘」으로 시작함(먼저 승인 취소)
- 초안 카드: `<article>` 1개 안에 본문 글(`<p>`)과 `question-approve` 단추. 승인한 문항 카드에는 `question-approve` 없음, 승인 취소 단추는 표지 `question-unapprove`

- [x] **11-1.** 표지 확인: `source-text`, `source-save`, `ai-draft`, `question-body`, `question-choice-1~4`, `question-correct`, `question-criterion`, `question-evidence`, `question-evidence-source`, `question-save`, `question-approve`, 「응시 목록」 링크
- [x] **11-2.** 자료 저장 → 근거가 자료에 있는 문항 저장 → 그 본문이 보이는 카드의 승인 단추 → 승인됨
- [x] **11-3.** 근거가 자료에 없는 문항 승인 → `result`가 「막힘」으로 시작함(처음엔 글이 화면 밖에 떠서 안 보임, E18에서 고침)
- [x] **11-4.** 응시자 화면과 외부인 화면에 위 표지가 하나도 없음(외부인 확인함, 응시자는 2026-12-11 과제 13에서 응시자1로 확인, E26)
- [x] **11-5.** 커밋: `feat: 출제자 대회 화면과 응시 목록`(b41e9d6 고치기 전, 고친 커밋은 따로)

### 과제 12: AI 초안

**파일:** 만듦 `lib/ai/draft.ts`, `app/api/ai-draft/route.ts`, 시험 `tests/unit/draft.test.ts`

**인터페이스:**
- 만듦: `parseDraft(raw: string): DraftQuestion[]`, `DraftQuestion = { body: string; choices: [string, string, string, string]; correct: 1|2|3|4; criterion: string; evidence: string; evidence_source: string }`. 형식이 틀리면 예외
- 라우트 `POST /api/ai-draft` 본문 `{ contestId }` → `{ result: '제출: 초안 N개' } | { result: '실패: 까닭' }`. 서버에서 자료를 `qz_contest_view`로 읽고 OpenRouter를 부른 뒤 초안마다 `qz_save_question(..., 'ai')`
- **바꿈(2026-12-11 구현 때 결정)**: 라우트 대신 다른 출제자 기능과 같은 서버 액션 `aiDraft(contestId, sourceText)`(`app/actions/questions.ts`). 단추를 누르면 자료 칸 글을 먼저 `qz_save_source`로 저장(공고 「source-text의 자료로 초안을 만듦」, 내 대회·시작 전 확인을 DB가 함)한 뒤 OpenRouter를 부름. 성공 글은 다른 출제자 결과와 같이 「저장: AI 초안 N개를 만듦」. `origin='ai'`는 내보내지 않는 함수에서 서버가 정함(보안 리뷰 2 지적 5번)

- [x] **12-1.** 시험 작성: 올바른 JSON → 배열. 선택지 3개, `correct = 5`, JSON 아님, 코드 블록(```json)으로 감싼 JSON → 앞 셋은 예외, 마지막은 성공
- [x] **12-2.** 실패 확인 → 구현 → 통과(`83ba0e4`, 검토 지적 고침은 E21)
- [x] **12-3.** 키를 일부러 비운 채 `ai-draft` 누름 → `result`가 「실패」로 시작하고 손으로 넣는 칸 안내가 보임
- [x] **12-4.** 키를 넣고 누름 → 초안 카드가 생김(12-3·12-4 사용자 확인 2026-12-11, E23. 첫 시도는 승인 문항이 있어 자료 바꾸기가 막힘, E22)
- [x] **12-5.** 커밋: `feat: AI 문항 초안과 실패 처리` → 실제는 `83ba0e4`(기능, 고치기 전)·`39e019f`(검토 지적 고침), 태그 QUIZ_12_01~03

### 과제 13: 응시자 화면: 응시, 내 답안, 순위표

**파일:** 만듦 `app/contests/[id]/PlayerPanel.tsx`, `app/contests/[id]/attempt/page.tsx`, `app/contests/[id]/attempt/AttemptForm.tsx`, `app/contests/[id]/my/page.tsx`, `app/contests/[id]/leaderboard/page.tsx`, `app/actions/attempts.ts`

**인터페이스:**
- 서버 액션 `startAttempt(contestId)`, `submitAttempt(attemptId, answers)`, `recordLeave(attemptId)` → 과제 7 함수 호출
- 대회 화면: `qz_my_attempt`가 없으면 `start-attempt`, 미제출이면 「이어 풀기」 링크(표지 없음), 제출했으면 `my-answers-link`. 모두에게 `leaderboard-link`
- `AttemptForm`(클라이언트): 문항마다 `attempt-question` 요소 안에 `answer-choice` 라디오 4개. 남은 시간 표시(0이 되어도 칸과 단추는 그대로). `visibilitychange`(hidden)와 `blur`가 1초 안에 함께 오면 1번만 `recordLeave`. 「응시 화면을 N번 벗어났습니다. 이 횟수는 출제자에게 보입니다.」 표시. `submit-answers` 누르면 `result`에 「제출」 또는 「지각」
- 내 답안: `qz_my_answers`. 공개 전에는 행 안에 「정답」, 「오답」, 「맞음」, 「틀림」, ✓를 쓰지 않음
- 순위표: `qz_leaderboard`. `rank`, `score`, `elapsed` 칸에는 숫자만

- **공고 대조로 더한 것(2026-12-11 시작 전 점검)**
  - 12/4판 추가: 응시 화면은 그 응시의 문항 전체를 한 화면에 보임(「다음」으로 나누지 않음), `answer-choice`는 그 문항의 `attempt-question` 요소 안. 제한 시간이 지난 뒤 다시 들어와도 문항과 선택지가 남아 있고 `submit-answers`로 낼 수 있어야 함(채점 프로그램은 300초 뒤 15초쯤 지나 냄)
  - `start-attempt`는 응시가 없는 응시자에게 늘 보이고, 시작 전·종료 뒤·문항 수 부족이면 누를 때 DB의 「막힘: …」을 `result`에 보임(2.4절). 출제자에게는 보이지 않음(DB도 응시자만 허용)
  - 남은 시간은 서버가 준 마감 시각과 서버 현재 시각의 차이로 셈(2.2절 5번 「서버 시각 기준」)
  - 내 답안의 「정답 공개 시각」 안내는 `my-answer-row` 밖에 둠(행 안에 「정답」 글자를 두지 않음)
  - 11-4의 응시자 부분(응시자 화면에 출제자 표지 없음)을 13에서 함께 확인
- **시험 준비 결정(사용자, 2026-12-11)**: 채점용 계정 5개(공고 4.2절)를 지금 만듦(사용자가 대시보드에서 만들고 클로드가 `qz_profiles`를 SQL로 넣음), 응시 시험용 「시험용 대회2」와 승인 문항 5개는 클로드가 SQL로 바로 넣음(앱 화면을 거치지 않은 시험 데이터, 12/15 09시 전 정리 대상. 뒤에 E33에서 「마감 전에 사용자가 정함」으로 바로잡음, 아래 「사용자 요청으로 나중에 고칠 것」), 화면 시험은 사용자가 앱 안 브라우저에 응시자1로 로그인해 두고 클로드가 조작
- [x] **13-1.** 시험용 응시자로 응시 → 새로 고침해도 같은 순서·같은 응시 → 제출 → 「제출」
- [x] **13-2.** 다른 탭으로 갔다 옴 → 횟수 1 증가, 출제자 응시 목록의 `leave-count`도 같음
- [x] **13-3.** 5분 넘게 기다린 뒤 다시 들어가 제출 → 「지각」, 순위표에 없음
- [x] **13-4.** 내 답안 공개 전 → `my-answer-row` 안에 정답 관련 글 없음, `correct-choice` 없음
- [x] **13-5.** 로그아웃 상태로 첫 화면 → 대회 → 순위표까지 감
- [x] **13-6.** 커밋: 2dc09d7·07b574f·8f92e4a(QUIZ_13_01, E25 고치기 전), bd0515a(E25 고침), 6e062d1(시험 기록, QUIZ_13_02), 35da905(리뷰 결과·결정, QUIZ_13_03, 리뷰 지적 고치기 전), cc118ba(리뷰 지적 고침, E29)
  - 확인(2026-12-11, 앱 안 브라우저, 클로드 조작·사용자 로그인): 13-1 응시자1·3(E26, E25), 13-2 JS 이벤트로 1번·1.5초 뒤 2번, 출제자 목록 2·0·1(E28, 실제 탭 전환은 14에서 Playwright로), 13-3 응시자2(E27), 13-4 응시자1(E26), 13-5 curl(E28)
  - 오류: 제출 뒤 result가 사라짐(E25) → 고침
  - 리뷰(2026-12-11): 보안 리뷰 5(`docs/review/security-review-05-player.md`), QA 리뷰 1(`docs/review/qa-review-01-player.md`). 받아들인 S1·Q1~Q7은 E29로 고침, S2·S3·Q8·Q9는 받아들이지 않음(이유는 리뷰 문서)
  - **설계 바꿈**: 마이그레이션 008(`qz_get_attempt`에 `server_now`, 새 함수 `qz_server_now()`). 남은 시간을 Next 서버 시각이 아니라 DB 시각 기준으로 셈. 테이블·열은 바꾸지 않음(README의 DB 변경 목록 대상 아님)
  - 정답 공개 확인: 짧은 「시험용 대회3」(03:49~03:55, 공개 04:00)으로 확인(04:00:28 정답 칸 5개, E30)

### 과제 14: 배포, 채점용 계정, 마감 문서

**파일:** 만듦 `db/schema.sql`, `README.md`

- [x] **14-1.** (사용자) Vercel에 저장소를 연결하고 환경 변수를 넣음. **`SITE_URL`에 실제로 접속할 운영 주소(`https://…`)를 넣음**(보안 리뷰 3 A, E19. 형식이 틀리면 깃허브 로그인이 오류를 냄. 넣지 않으면 Vercel 운영 주소(*.vercel.app)를 씀). Supabase 인증의 사이트 주소와 돌아올 주소에 같은 주소의 `/auth/callback`을 와일드카드 없이 넣음. 미리보기 배포의 깃허브 로그인은 지원하지 않음 — 끝남(2026-12-11, E31 1절: SITE_URL, Supabase 주소 설정)
- [x] **14-2.** 배포 주소에서 깃허브 로그인 → 인증 뒤 배포 주소로 돌아옴 — 끝남(2026-12-11 04:27, E31 2절)
- [x] **14-3.** (사용자) 채점용 계정 5개를 공고 4.2절 1번 표의 이메일·표시 이름과 쪽지의 비밀번호로, 확인 메일 없이 만듦. 클로드는 `qz_profiles`에 역할과 표시 이름을 넣는 SQL만 준비함(비밀번호 없음) — 끝남(2026-12-11 02:43, AGENT-LOG). 2026-12-12 23:28 DB를 읽어 5개 모두 이메일 확인됨·표시 이름·역할이 공고 표와 같음을 다시 확인. 비밀번호 로그인은 23:38~23:39 사용자가 5개 모두 성공(E42)
- [x] **14-4.** 배포 앱의 화면마다 공고 2.6.11항 점검 코드 실행, ② 줄이 「없음」
  - [고침 2026-12-12 KST, E35] 23개 화면 실행. ② 줄은 대회1 출제자 화면의 `question-unapprove`만 나옴. 공고 2.6.5항 「승인 취소 단추를 두면 다른 표지를 붙임」에 따른 것이라 정상(위 줄의 「없음」은 이 예외를 빠뜨린 표현). 점검 중 외부인 응시 목록의 「실패」 표시를 찾아 고침(E36)
- [x] **14-5.** publishable 키만으로 직접 요청(테이블 쓰기, `qz_questions` 읽기, 남의 응시 함수 호출)을 보내 모두 막히는지 확인하고 출력 원문을 남김
  - 2026-12-12: 사용자가 배포 앱 콘솔에서 4가지 상태로 실행, 모두 막힘(E37). 공개 전 정답 칸과 「이미 응시」·「시작한 대회 잠금」 까닭은 진행 중 대회5에서 다시 확인해 모두 통과(E38)
- [x] **14-6.** Supabase MCP로 현재 테이블·제약·정책을 SQL로 내보내 `db/schema.sql` 저장 — 2026-12-12 03:37 내보냄(테이블 6·인덱스 4·RLS 6·함수 31·트리거 7·정책 6·권한). 접근 제한이 함수·권한에도 있어 함께 담음. 도구 결과를 손으로 옮기지 않고 그대로 꺼내 원문과 같음 확인, 마이그레이션 001~009와 이름 대조 일치. 다시 실행해 보는 시험은 못 함(로컬에 Postgres 없음, DB에 같은 이름이 있음)
- [x] **14-7.** `README.md`: 앱 주소, 역할별 쓰는 법(3줄 안팎), 접근 제한 방식(2가지를 함께 씀), 더한 테이블(`qz_contest_sources`)과 열, 단계별 문서 경로 — 2026-12-12 03:45 작성. 공고 4.2절 2번(19쪽)·2.7.2항(10쪽)·3.3절 2번(14쪽) 요구를 따름. 단추 이름·열 목록·환경 변수 이름을 코드와 db/schema.sql에 맞춰 확인(처음 쓴 「새 대회」「.env.local」「기본 모델」을 실제와 맞게 고침). 사용자 검토로 외부인 쓰는 법·빈 답 제출 문구·SITE_URL을 더 고침(E41)
- [x] **14-8.** 커밋: `docs: 배포 정보와 DB 정의` — 태그 QUIZ_14_01
- [x] **14-9.** 최종 검토(E42)에서 찾은 문제 고침: 빈칸 문자 승인 우회, 글자 수 제한, 없는 대회 순위표, README·DESIGN — 2026-12-12 23:57, 태그 QUIZ_14_02
- [x] **14-10.** 보안 헤더 3개, DB 전체 회귀 207/207, schema.sql 대조(E43, 태그 QUIZ_14_03), 최신 배포 앱 로그인 전체 시험(E44) — 2026-12-13 00:34. 
- [x] **14-11.** 화면 이탈 빈틈 고침(E45, 사용자 지시) — 2026-12-13 01:05 코드·실제 브라우저 측정 끝, 태그 QUIZ_14_05. 배포 d72a443에서 응시 화면·출제자 화면·DB 대조 끝(2026-12-13 01:20, E46). 사용자 수용, 사용자가 직접 확인함(E48, 세 곳 5번 일치), 주소창 클릭은 한계로 두고 휴대전화는 하지 않기로 함. 한계는 E47(2026-12-13 01:29)
- [x] **14-12.** 깃허브 계정 사용 화면(E49), 시험용 대회1 삭제, 앱 개발 마감 점검(E50) — 2026-12-13 02:02

## 이 계획 밖에서 따로 할 것 (공고가 요구함)

- `docs/TEST-PLAN.md`: 공고 2장 규칙마다 화면 시험(Playwright)과 직접 요청 시험을 정함. 과제 9를 시작하기 전에 씀
- `.claude/agents/`(역할별 서브에이전트, 예: 보안 리뷰어), `.claude/skills/`, `.claude/commands/`(커스텀 명령어 1개 이상): 과제 3~8을 하는 동안 만들어 리뷰에 씀(공고 3.3절 2·3번)
- 마감 전 확인: `final` 태그, `.git`이 든 zip, Supabase가 일시정지되지 않았는지(공고 4.1)

## 사용자 요청으로 나중에 고칠 것

- **[고침: 과제 11, 사용자 확인 E18-12]** (2026-12-10, 과제 10 확인 중 사용자 요청) 폼이 「막힘」·「실패」로 막혀도 넣었던 값이 지워지지 않게 함. 대회 열기부터, 같은 방식의 폼(문항 넣기, 자료 저장 등)에도 적용. 액션이 받은 값을 돌려주고 칸의 `defaultValue`로 다시 채움(증거 E16)
- **[고침 2026-12-12 00:42 KST, E33]** 시험용 대회1~4와 시험 데이터를 지울지 **마감(12/14 23:59) 전에** 사용자에게 묻고 정함. 마감 뒤에는 공고 1.1절대로 저장소·Vercel·Supabase에서 아무것도 바꾸지 않음(예외: 저장소 공개 전환, 일시정지된 DB 깨우기). 공고 4.2절 1번상 채점용 계정으로 미리 연 대회·응시는 남아도 됨
  - (고치기 전: 「시험용 대회1(2026-12-15 09:00 시작)을 시작 전에 정리함」 — 마감 뒤 변경 금지를 빠뜨림)
