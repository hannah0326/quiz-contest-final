<!-- 작성: 2026-12-12 03:39 KST -->
<!-- 고침: 2026-12-12 23:55 KST(최종 검토 E42: 화면에 없는 「초안 고치기」를 뺌, 「제목」을 화면 글자 「대회 이름」으로) -->
<!-- 고침: 2026-12-12 03:45 KST(사용자 검토: 외부인 쓰는 법 더함, 「모든 문항」 뺌, SITE_URL 더함) -->
# 공정한 온라인 퀴즈 대회 웹 앱

출제자가 자료를 넣고 문항을 만들어 대회를 열면, 응시자가 정해진 시간 안에 풀고 순위표로 결과를 보는 앱입니다. 기말 과제(공고 12/4판)로 만들었습니다.

- 앱 주소: https://quiz-contest-final-swart.vercel.app
- 만든 것: Next.js 16(App Router), React 19, Supabase(Auth·Postgres), OpenRouter(AI 문항 초안), Vercel 배포
- 로그인: 깃허브 로그인, 채점용 이메일·비밀번호 로그인

## 쓰는 법

처음 로그인하면 역할(출제자 또는 응시자)과 표시 이름을 고릅니다. 역할은 한 번 고르면 바꿀 수 없습니다.

**출제자**
1. 첫 화면의 「대회 열기」에서 대회 이름과 시작·종료 시각(6분~24시간)을 넣어 대회를 엽니다.
2. 대회 화면에서 자료를 저장하고, 문항을 직접 넣거나 「AI 초안 만들기」로 초안을 받아, 초안마다 확인하고 승인합니다(승인 문항 5~20개, 근거 문장은 자료에 있어야 함). 저장한 초안은 고칠 수 없으니, 바꾸려면 「초안 지우기」로 지우고 다시 넣습니다.
3. 대회가 시작되면 대회와 문항은 고칠 수 없고, 「응시 목록」에서 응시자별 시작·제출 시각과 화면 이탈 횟수를 봅니다.

**응시자**
1. 첫 화면의 대회 목록에서 진행 중인 대회를 골라 「응시 시작」을 누릅니다(대회마다 1번).
2. 제한 시간 5분 안에 답을 골라 제출합니다(고르지 않은 문항이 있어도 낼 수 있음). 문항과 선택지 순서는 사람마다 다르고, 시간이 지나 내면 지각 제출로 기록됩니다.
3. 제출하면 내 점수를 바로 보고, 정답은 종료 시각 5분 뒤 「내 답안」에서 봅니다. 순위표는 로그인하지 않아도 볼 수 있습니다.

**외부인(로그인하지 않은 사람)**
1. 첫 화면에서 대회 목록과 각 대회의 상태(시작 전·진행 중·끝남)를 봅니다.
2. 대회 화면에서 대회 이름, 시작·종료 시각, 출제자 이름을 보고, 「순위표」에서 순위·이름·점수·걸린 시간을 봅니다(이메일은 보이지 않음).
3. 응시하거나 내 답안을 보려면 로그인해야 합니다(응시·내 답안 화면은 로그인 화면으로 보냄).

## 접근 제한 방식: 2가지 방식을 함께 씀

강의 7장 방식과 강의 8장 방식을 함께 씁니다. 규칙의 판단은 DB에서 합니다(자세한 까닭은 `docs/DESIGN.md` 1절).

- **강의 8장 방식(Supabase 로그인과 RLS)**: 모든 `qz_` 테이블에 RLS를 켜고, 읽기 정책으로 자기 것만 엽니다(내 프로필·내 응시·내 답안, 출제자는 자기 대회의 자료·문항). 테이블 쓰기 권한은 모두 막고, 쓰기는 `auth.uid()`와 서버 시각 `now()`로 규칙을 확인하는 DB 함수로만 합니다. 잠금 트리거가 시작한 대회·문항, 제출한 답안, 역할 변경을 한 번 더 막습니다.
- **강의 7장 방식(서버 코드가 골라 보냄)**: 화면은 Next.js 서버 코드가 로그인한 사용자의 세션으로 DB 함수를 불러 필요한 값만 받아 만듭니다. 정답은 정답 공개 시각 전에는 응답에 넣지 않고, 순위표에는 이메일을 넣지 않습니다. OpenRouter 키는 서버 코드에서만 읽고, Supabase secret 키는 쓰지 않습니다.

## DB 구조와 공고 2.7.3항에서 바꾼 것

정의 전체는 [`db/schema.sql`](db/schema.sql)에 있습니다(적용 순서대로 나눈 원본은 `supabase/migrations/`). 2.7.3항의 테이블과 열은 이름 그대로 두고, 아래만 더했습니다. 옮기거나 지운 테이블·열은 없습니다.

| 테이블 | 더한 것 | 쓰임 |
|---|---|---|
| `qz_contest_sources`(새 테이블) | `contest_id`(`qz_contests.id`, 기본 키), `source_text`, `updated_at` | 대회의 자료. 출제자 본인만 읽음(문항 근거 확인, AI 초안 입력) |
| `qz_profiles` | `created_at` | 만든 시각 |
| `qz_contests` | `created_at` | 만든 시각 |
| `qz_questions` | `criterion`, `evidence`, `evidence_source`, `origin`(`manual`·`ai`), `created_at` | 판단 기준, 근거 문장, 근거의 출처, 직접 넣음·AI 초안 구분 |
| `qz_attempts` | `is_late`, `leave_count`, `question_order`, `choice_orders` | 지각 제출 여부, 화면 이탈 횟수, 응시자별 문항 순서와 선택지 순서 |
| `qz_responses` | 없음 | — |

## 단계별 문서

모두 공고 3.3절 2번의 기본 경로에 있습니다.

| 문서 | 경로 |
|---|---|
| PRD | `docs/PRD.md` |
| 설계 | `docs/DESIGN.md` |
| 구현 계획 | `docs/PLAN.md` |
| 시험 계획 | `docs/TEST-PLAN.md` |
| 커스텀 명령어 | `.claude/commands/task-report.md`, `.claude/skills/db-test/`, `.claude/skills/evidence/` |
| 서브에이전트 | `.claude/agents/` |
| 클로드 작업 규칙 | `CLAUDE.md` |
| 리뷰·도구 기록, 증거 | `docs/review/`, `docs/evidence/INDEX.md` |

## 직접 실행하기

```
npm install
npm run dev
```

`.env`(또는 `.env.local`)에 아래 환경 변수가 있어야 합니다(값은 저장소에 넣지 않음).

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Supabase 주소와 공개(publishable) 키
- `OPENROUTER_API_KEY`(서버에서만 읽음), `OPENROUTER_MODEL`(넣지 않으면 `openai/gpt-4o-mini`)
- `NEXT_PUBLIC_SUBMITTER`: 화면 아래 제출자 표지
- `SITE_URL`: 깃허브 로그인 뒤 돌아올 앱 주소(서버에서만 읽음). 배포에서는 실제 접속 주소를 넣어야 하고, 없으면 Vercel이 넣는 `VERCEL_PROJECT_PRODUCTION_URL`을 쓰며 둘 다 없으면 로그인 때 오류를 냄. 로컬 개발에서는 넣지 않으면 `http://localhost:3000`
- `NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA`: 화면 아래 빌드 번호 표지(Vercel이 넣음)

시험: `npx vitest run`(단위 시험), DB 시험은 `supabase/tests/`(pgTAP)
