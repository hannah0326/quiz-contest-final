<!-- 작성: 2026-12-08 03:20 KST -->

# 설계: 공정한 온라인 퀴즈 대회 웹 앱

- 요구사항은 `docs/PRD.md`의 F·N 번호를 따름
- 「(제안)」은 공고에 없어 우리가 정한 것. 구현 계획 단계에서 바꿀 수 있음
- 라이브러리의 구체적인 API는 구현 계획 단계에서 공식 문서(Context7)로 확인한 뒤 정함

## 1. 접근 방식

| 방식 | 내용 | 판단 |
|---|---|---|
| A. 서버 제한만(강의 7장) | 서버 코드가 데이터를 걸러 보냄 | 채택 안 함. 제출물에 Supabase 주소와 publishable 키가 들어가므로, 테이블을 닫지 않으면 직접 요청으로 뚫림 |
| B. RLS만(강의 8장) | 브라우저가 Supabase에 직접 접근하고 RLS가 막음 | 채택 안 함. 시각, 채점, 섞기 규칙을 정책만으로 쓰면 복잡하고 빈틈이 생기기 쉬움 |
| **C. 둘 다** | 테이블은 RLS로 기본 차단하고, 규칙이 걸린 동작은 DB 함수가 서버 시각으로 처리함. 화면은 Next.js 서버 코드를 거침 | **채택**. 사용자가 고름. 수업에서도 둘 다 막는 것이 가장 좋다고 함 |

### 1.1 원칙
1. **판단은 DB에서**: 규칙을 판단하는 코드는 DB 함수와 트리거에 둠. Next.js 서버 코드는 화면을 만들고 DB 함수를 부르는 역할만 함. 그래서 화면을 거치든 publishable 키로 직접 부르든 같은 규칙이 적용됨
2. **기본은 차단**: 모든 `qz_` 테이블에 RLS를 켜고, 꼭 필요한 읽기만 정책으로 엶. 쓰기는 테이블에 직접 하지 않고 DB 함수로만 함
3. **브라우저가 보낸 값은 믿지 않음**: 사용자는 `auth.uid()`, 시각은 `now()`, 점수는 DB가 계산한 값만 씀
4. **응답에 안 보일 것은 처음부터 넣지 않음**: 정답, 남의 답안, 이메일은 필요한 사람에게만 DB 함수가 골라서 돌려줌
5. **secret 키를 쓰지 않음** (제안): 서버 코드도 로그인한 사용자의 세션과 publishable 키로 DB를 부름. 그래야 서버 코드의 실수가 RLS를 건너뛰지 않음. OpenRouter 키만 서버 환경 변수로 둠

## 2. 구성

```
브라우저 ──> Next.js(App Router, Vercel)
              ├ 서버 컴포넌트: DB 함수로 읽어 화면을 만듦
              ├ 서버 액션 / 라우트 핸들러: DB 함수 호출, AI 초안
              └ OpenRouter 호출(서버에서만)
           ──> Supabase
              ├ Auth: 깃허브 OAuth, 이메일·비밀번호
              ├ 테이블(qz_*) + RLS
              └ DB 함수(규칙 판단) + 트리거(잠금)
```

- 응시 화면의 화면 이탈 기록만 브라우저에서 이벤트를 받아 서버 액션(또는 DB 함수)을 부름
- 환경 변수 이름만 적음: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`(제안), `NEXT_PUBLIC_SUBMITTER`(제안), `NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA`(Vercel이 넣음). 뒤에 더함: `SITE_URL`(2026-12-11 보안 리뷰 2·3, 36bf6a2·13a97f0. 서버에서만 읽음)

## 3. DB

### 3.1 테이블 (공고 2.7.3 + 더한 열)

굵은 글씨는 공고가 정한 이름이고, 나머지는 더한 열임(README에 명시함, 공고 2.7.2).

| 테이블 | 열 |
|---|---|
| `qz_profiles` | **`user_id`**(PK, `auth.users` 참조), **`display_name`**, **`role`**(`setter`/`player`), `created_at` |
| `qz_contests` | **`id`**, **`setter_id`**, **`title`**, **`starts_at`**, **`ends_at`**, `created_at` |
| `qz_contest_sources`(더함) | `contest_id`(PK, `qz_contests` 참조), `source_text`(대회의 자료), `updated_at` |
| `qz_questions` | **`id`**, **`contest_id`**, **`body`**, **`choices`**(`text[]` 4개), **`correct_choice`**(1~4), **`approved`**, `criterion`, `evidence`, `evidence_source`, `origin`(`manual`/`ai`), `created_at` |
| `qz_attempts` | **`id`**, **`contest_id`**, **`player_id`**, **`started_at`**, **`submitted_at`**, **`score`**, `is_late`, `leave_count`, `question_order`(문항 id 배열), `choice_orders`(문항별 선택지 순서, `jsonb`) |
| `qz_responses` | **`attempt_id`**, **`question_id`**, **`choice`**(1~4, 섞기 전 번호). PK는 (`attempt_id`, `question_id`) |

- 자료를 별도 테이블 `qz_contest_sources`에 둔 것은 제안임
  - 까닭: 근거 문장이 자료에서 그대로 따온 문장이라, 자료가 응시자에게 보이면 답의 단서가 됨. `qz_contests`는 외부인도 읽어야 하므로 같은 행에 두면 RLS로 열만 가릴 수 없음
- 제약
  - `qz_attempts`에 (`contest_id`, `player_id`) 유일 제약 → 한 대회 한 응시(F17)
  - `qz_contests`에 `ends_at - starts_at`이 6분 이상 24시간 이하인지 검사(F7)
  - `qz_questions.choices`는 길이 4, `correct_choice`·`qz_responses.choice`는 1~4

### 3.2 RLS 정책 (읽기)

| 테이블 | 누가 읽나 |
|---|---|
| `qz_profiles` | 본인 행만 |
| `qz_contests` | 누구나(외부인 포함). 대회 목록과 대회 화면용 |
| `qz_contest_sources` | 그 대회의 출제자만 |
| `qz_questions` | 그 대회의 출제자만. **응시자와 외부인은 테이블을 직접 읽을 수 없음**(정답 열이 같은 행에 있기 때문) |
| `qz_attempts` | 본인 응시만 |
| `qz_responses` | 본인 응시의 답만 |

- 쓰기(INSERT, UPDATE, DELETE) 정책은 두지 않음. 모든 쓰기는 아래 DB 함수로만 함
- `anon`, `authenticated` 역할의 테이블 권한도 필요한 SELECT만 남기고 거둠
- 테이블에 직접 하는 쓰기까지 막혔는지는 시험 계획에서 직접 요청으로 확인함

### 3.3 DB 함수

모두 `security definer`로 만들고 안에서 `auth.uid()`와 `now()`로 판단함. 막을 때는 「막힘: 까닭」 형식의 오류를 냄.

- `security definer` 함수는 `search_path`를 고정함
- 실행 권한: Postgres는 새 함수의 실행 권한을 기본으로 모두(`public`)에게 주므로, 만든 뒤 `public`과 `anon`의 실행 권한을 거두고 필요한 역할에만 줌. `anon`에는 `qz_leaderboard`와 `qz_contest_view`만 줌(외부인도 대회 화면과 순위표를 봄)

| 함수 | 하는 일과 검사 |
|---|---|
| `qz_choose_role(role, display_name)` | 프로필이 없을 때만 만듦. 이미 있으면 막힘(F4, F29). 이름은 빈칸이 아니고 40자까지(화면 입력 제한과 같음, `010`) |
| `qz_create_contest(title, starts_at, ends_at)` | 출제자인지, 시작 시각이 지금 이후인지, 길이 6분~24시간인지(F5~F7). 대회 이름은 빈칸이 아니고 100자까지(화면 입력 제한과 같음, `010`) |
| `qz_update_contest(...)` | 대회의 출제자인지, 시작 전인지, 길이 규칙(F5~F7, F9) |
| `qz_save_source(contest_id, source_text)` | 대회의 출제자인지, 시작 전인지. 자료는 대회마다 1개(넣거나 고침). 승인한 문항이 있으면 내용 변경을 막음(F10) |
| `qz_save_question(...)` | 대회의 출제자인지, 시작 전인지. 초안(`approved = false`)으로 저장(F11, F13) |
| `qz_approve_question(id)` | 출제자, 시작 전, 아직 초안인지 확인. 자료가 있는지와 승인 조건 4가지 검사(F14) |
| `qz_delete_question(id)`, 승인 취소 | 출제자, 시작 전(F9) |
| `qz_start_attempt(contest_id)` | 응시자인지, 자기 대회가 아닌지, 시작~종료 사이인지, 승인 문항이 5~20개인지, 기존 응시가 없는지. 순서를 섞어 저장(F16~F19) |
| `qz_get_attempt(attempt_id)` | 본인 응시의 문항과 섞인 선택지를 돌려줌. **정답은 넣지 않음**. 시간이 지나도 돌려줌(F20, F21) |
| `qz_submit_attempt(attempt_id, answers)` | 본인, 미제출인지 확인. `submitted_at = now()`, 지각 여부, 점수 계산(지각이면 0점)(F21, F22, F24) |
| `qz_record_leave(attempt_id)` | 본인, 미제출일 때 `leave_count`를 1 올림(F23) |
| `qz_my_answers(contest_id)` | 본인 답안과 점수. 정답 공개 시각 전에는 정답과 맞고 틀림을 넣지 않음(F25, F26) |
| `qz_leaderboard(contest_id)` | 누구나 부를 수 있음. 대회 진행 중에도 보임. 제한 시간 안에 낸 응시만, 순위·이름·점수·걸린 시간만 돌려줌(F28) |
| `qz_attempt_list(contest_id)` | 대회의 출제자만. 응시마다 이름, 제출 상태, `leave_count`를 돌려줌. 이메일은 넣지 않음(F23) |
| `qz_contest_view(contest_id)` | 누구나(외부인 포함) 부를 수 있음. 제목, 시각, 출제자 이름을 돌려줌. **자료와 정답 포함 문항은 출제자 본인에게만** 줌. 외부인은 `auth.uid()`가 없어 본인 판정이 `false`임 |

- 승인 조건의 세부 판정 (제안)
  - 빈칸인지 보거나 글을 견줄 때는 `qz_clean()`으로 정리한 글을 씀: 자모를 합치고(NFC), 폭 0 문자를 지우고, 탭·줄바꿈·전각 빈칸 같은 빈칸을 보통 빈칸 하나로 줄이고, 앞뒤를 지움. 저장하는 글은 바꾸지 않음(`010`, E42 1번, 고침 2026-12-12 23:55 KST)
  - 최상급 표현: 본문(선택지 포함, 제안)에 6개 낱말 가운데 하나라도 들어 있으면 판단 기준이 비어 있지 않아야 함
  - 근거 문장: 앞뒤 공백을 지우고, 연속 공백을 하나로 줄인 뒤 자료 안에 그대로 들어 있어야 함
  - 선택지: 앞뒤 공백을 지운 4개가 모두 달라야 하고 비어 있지 않아야 함
- 제출 답안 검사: 그 응시의 문항에 대한 답만 받고, 선택지 번호는 1~4(섞기 전 번호)여야 함. 답하지 않은 문항은 틀린 것으로 셈 (제안)
- 지각 판정: `now() > started_at + 5분`이면 지각
- 걸린 시간: `floor(extract(epoch from submitted_at - started_at))`
- 순위: 점수 내림차순, 걸린 시간 오름차순으로 `rank()`(같으면 같은 순위, 다음은 건너뜀)
- 정답 공개 시각: `ends_at + 5분`

### 3.4 트리거 (두 번째 잠금)
- 대회 시작 뒤에는 `qz_contests`의 시각·자료와 `qz_questions`의 변경을 막는 트리거를 둠. 나중에 함수를 잘못 고쳐도 규칙이 지켜지게 함(F9)
- 승인한 문항이 있는 대회의 자료 내용 변경·삭제를 막는 트리거를 둠(`qz_sources_lock`에 더함, F10)
- `qz_profiles.role` 변경과 `qz_attempts`의 `score`, `submitted_at`, `started_at` 변경을 막는 트리거를 둠. 제출 함수 안에서 한 번만 바꾸는 경우는 허용함(F29)
  - 미제출에서 제출로 바뀔 때도 `submitted_at = now()`, `is_late`는 서버 시각으로, `score`는 저장된 답안대로 센 값(지각이면 0)이어야 함. 관리자 권한으로도 다른 점수를 넣지 못함(보안 리뷰 1의 1번, `007`)
  - `qz_attempts`의 DELETE는 언제나 막고, INSERT는 미제출 상태이고 시작 시각이 서버 시각 이전일 때만 받음(`007`)
  - 한계: DB 소유자는 트리거를 끌 수 있음. 마감 뒤 DB 변경 금지(공고 3.2절 1번)로 관리함
- `qz_questions.choices`는 1차원 배열만 받음(check 제약, `007`). 모든 `qz_` 함수의 `search_path`는 `public, pg_temp`(`007`)

## 4. 화면 (공고 2.6)

| 경로 | 보이는 것과 표지 |
|---|---|
| `/` | 대회 목록 전체(`contest-link`, 쪽 나누기 없음), 로그인 칸(`login-email`, `login-password`, `login-submit`, `login-github`), `logout`, 출제자에게 `contest-new` |
| `/onboarding` | 역할 선택(처음 한 번) |
| `/contests/new` | `contest-title`, `contest-starts`(`datetime-local`), `contest-ends`, `contest-save`, `result` |
| `/contests/[id]` | 대회 정보와 시각, `leaderboard-link` |
| ├ 출제자 | `source-text`, `source-save`, `ai-draft`, 문항 입력(`question-body`, `question-choice-1~4`, `question-correct`, `question-criterion`, `question-evidence`, `question-evidence-source`, `question-save`), 초안 카드(본문 글 + `question-approve`), 「응시 목록」 링크, `result` |
| └ 응시자 | 응시 전: `start-attempt`. 응시 중: 이어 풀기 링크(표지 없음). 제출 뒤: `my-answers-link`. `result` |
| `/contests/[id]/attempt` | 문항 전체(`attempt-question`), 그 안의 선택지(`answer-choice`), 남은 시간, 화면 이탈 횟수 안내, `submit-answers`, `result` |
| `/contests/[id]/my` | `my-answers` 안에 `my-score`, `my-answer-row`(`my-choice`, 공개 뒤 `correct-choice`) |
| `/contests/[id]/leaderboard` | `leaderboard-row`(`rank`, `name`, `score`, `elapsed`는 숫자만) |
| `/contests/[id]/attempts` | 출제자의 응시 목록(`leave-count`) |
| 모든 화면 아래쪽 | `build-sha`(앞 7자리), `submitter` |

- 시각 입력: `datetime-local` 값에는 오프셋이 없으므로 서버에서 `+09:00`을 붙여 읽음. 이미 오프셋이 있으면 그대로 읽음(F8)
- 화면 이탈 감지(규칙은 `lib/leave.ts`, 고침 2026-12-13 01:05 KST, E45): 한 번 나갔다 온 것을 1번으로 셈
  - 탭 숨김(`visibilitychange`)·창 포커스 잃음(`blur`): 나갈 때 바로 셈. 돌아올 때까지 온 이벤트는 같은 1번이고, 1초 안에 다시 나가도 1번
  - 새로 고침: 세지 않음(E38). 페이지를 내리는 동안의 이벤트는 무시하고 내린 표시만 `localStorage`에 남겨, 다시 열 때 새로 고침이면 지우기만 함
  - 앱 안 링크(로고 등)로 나감: 응시 화면이 치워질 때 바로 셈. 나가 있는 동안의 탭 전환은 같은 1번
  - 탭을 닫거나 다른 주소로 감: 새로 고침과 그 순간에는 구분할 수 없어, 같은 브라우저에서 응시 화면을 다시 열 때 셈
  - 제출한 뒤에는 기록하지 않음
  - 한계: ① 닫고 다시 열지 않으면, 또는 다른 브라우저·기기·시크릿 창에서 다시 열면 닫은 것을 세지 못함 ② 브라우저가 강제로 꺼지면 표시가 남지 않음 ③ 새로 고침을 누른 뒤 5초 안, 화면이 다시 열리기 전에 나갔다 오면 세지 못함 ④ 다른 프로그램 창이 저절로 앞으로 나와도 1번으로 셈 ⑤ 옆 화면이나 다른 기기를 보는 것은 알 수 없음 ⑥ 주소창을 누르기만 해도 1번으로 셈(다른 창으로 간 것과 같은 `blur`라 구분할 수 없음, 사용자가 직접 확인하고 고치지 않기로 함, E48) ⑦ 응시자가 자기 브라우저에서 기록 요청을 막거나 나간 순간 인터넷이 끊기면 빠짐. 원인과 확인하지 못한 것은 `docs/evidence/raw/E47-leave-limits-for-report.md`
- 화면 표시는 공고 2.4의 세 방식 가운데 하나를 씀. 하지만 어느 경우든 DB 함수가 다시 막음

## 5. AI 초안 (공고 2.5)
- 라우트 핸들러(또는 서버 액션)가 출제자와 시작 전인지 확인한 뒤, 저장된 자료로 OpenRouter를 부름
- 응답은 JSON(본문, 선택지 4개, 정답, 판단 기준, 근거 문장, 근거의 출처)으로 받기를 요구하고, 형식을 검사한 뒤 `qz_save_question`으로 초안을 저장함(`origin = 'ai'`)
- 실패(키 없음, 네트워크 오류, 시간 초과, 형식 오류)하면 `result`에 「실패: 까닭」을 보여 주고, 손으로 넣는 칸을 가리킴
- AI가 만든 초안도 같은 승인 조건을 거침

## 6. 로그인과 계정
- 깃허브 OAuth: Supabase Auth에 깃허브 공급자를 켜고, 돌아올 주소를 배포 주소로 둠
- 이메일 로그인은 채점용 계정에 쓰고, 화면에는 이메일 가입 칸을 두지 않음
- Supabase의 「Allow new users to sign up」은 **켜 둠**
  - 까닭: 이 설정을 끄면 기존 사용자만 로그인할 수 있어, 처음 오는 깃허브 사용자도 가입하지 못함(Supabase 공식 문서 Auth General configuration)
  - 고친 내역: 처음에는 이 설정을 끄라고 적었음(커밋 `ea1b34b`)
- 이메일 공급자의 「Confirm email」은 켜 둠. 그러면 API로 이메일 가입을 해도 메일 확인 전에는 로그인할 수 없음. 확인을 마친 사용자도 깃허브 사용자와 똑같은 일반 사용자이고, 규칙은 DB 함수가 지킴
- 채점용 계정 5개는 대시보드에서 확인 메일 없이 만들고, `qz_profiles`에 역할과 표시 이름을 넣음. 비밀번호는 사용자가 직접 넣음

## 7. 구현자에게 남긴 것
- 라이브러리 버전과 구체적 API(`@supabase/ssr` 등): 구현 계획 단계에서 공식 문서로 확인함
- 화면 꾸밈, 남은 시간 표시 방식, 문구
- OpenRouter 모델 선택
- 시험 방법의 세부 사항은 `docs/TEST-PLAN.md`에서 정함
