<!-- 작성: 2026-12-10 14:53 KST -->
# 서브에이전트·스킬·커스텀 명령어 활용 기록

공고 3.3절 3번(보고서에 적을 것: 구별 원칙, 각각에 맡긴 일, 지적을 받아들였는지와 근거)을 위한 기록입니다.

## 구별 원칙 (강의 7.1.2항)

| 구분 | 실행 위치 | 이 과제에서 맡기는 일 |
|---|---|---|
| 서브에이전트(`.claude/agents/`) | 본 대화와 분리된 자기 대화 공간. 결과 요약만 돌려줌 | 맥락을 분리해야 하는 일. 특히 **만든 쪽이 놓치기 쉬운 검토**를 만든 대화와 떨어진 곳에서 하게 함 |
| 스킬(`.claude/skills/`) | 본 대화 안 | 같은 절차를 되풀이하는 일. 지금 대화의 맥락(방금 적용한 마이그레이션 등)을 그대로 씀 |
| 커스텀 명령어(`.claude/commands/`) | 본 대화 안. 사용자가 `/이름`으로 부름 | 과제마다 같은 형식으로 쓰는 보고 |

## 파일

| 파일 | 종류 | 도구 | 모델 | 출처 |
|---|---|---|---|---|
| `product-manager.md` | 서브에이전트 | Read, Grep, Glob, Write, Edit | sonnet | 강의 7.3.2.2목에서 만든 팀을 7.5.2.2목 방식으로 복사 |
| `backend-developer.md` | 서브에이전트 | Read, Grep, Glob, Edit, Write, Bash | sonnet | 위와 같음 |
| `frontend-developer.md` | 서브에이전트 | Read, Grep, Glob, Edit, Write, Bash | sonnet | 위와 같음 |
| `ai-integration-specialist.md` | 서브에이전트 | Read, Grep, Glob, Edit, Write, Bash | sonnet | 위와 같음 |
| `qa-engineer.md` | 서브에이전트 | Read, Grep, Glob, Bash(파일 수정 도구 없음) | haiku | 위와 같음 |
| `security-reviewer.md` | 서브에이전트(읽기 전용) | Read, Grep, Glob | sonnet | 강의 7.2.4.2목 code-reviewer 방식으로 새로 만듦 |
| `skills/db-test/SKILL.md` | 스킬 | (본 대화의 도구) | — | 과제 3~8에서 손으로 반복한 DB 시험 절차 |
| `skills/evidence/SKILL.md`, `skills/evidence/capture.ps1` | 스킬 | (본 대화의 도구) | — | 보고서 증거(원문, 클로드 창 캡처, INDEX)를 같은 절차로 남기려고 만듦(46f1465, 2026-12-10 15:30) |
| `commands/task-report.md` | 커스텀 명령어 | (본 대화의 도구) | — | 과제마다 쓰는 5항목 보고 |

복사할 때 바꾼 것(본 대화가 원본 `Study_05_02/.claude/agents/*.md`와 직접 `cmp`로 비교함. qa-engineer 서브에이전트를 쓴 것이 아님. 14:47에는 qa-engineer.md 하나만 비교했고, 2026-12-10 17:21에 5개를 모두 비교해 본문이 같음을 확인함. E17): 원본 5개에는 frontmatter의 `tools` 칸이 없어 모든 도구를 물려받았음. 강의 7.3.2.2목 교수 시연처럼 역할에 맞게 도구를 줄임(문서 담당 product-manager는 명령 실행 없음, 고칠 점을 알리는 qa-engineer는 파일 수정 없음). 본문은 원본 그대로임.

## 활용 기록

| 날짜(KST) | 누구에게(종류) | 맡긴 일 | 결과 파일 | 지적 | 받아들였는지와 근거 |
|---|---|---|---|---|---|
| 2026-12-10 15:05 | security-reviewer(서브에이전트) | `supabase/migrations` 001~006b 전체 보안 검토. 만든 대화와 맥락을 분리해 만든 쪽이 놓친 곳을 찾게 함 | `docs/review/security-review-01-migrations.md` | 보통 1(응시 잠금 트리거가 관리자 경로의 점수 조작·INSERT·DELETE를 막지 않음), 낮음 5 | 1·2번은 본 대화가 실제 DB에서 확인함. 사용자 결정: 1~4번 고침, 5·6번은 근거를 적고 받아들이지 않음(리뷰 파일 끝) |
| 2026-12-08 03:13 | `superpowers:brainstorming`(플러그인 스킬, Skill 도구로 부름) | 과제 공고를 읽고 무엇을 만들지 정리 | `docs/PRD.md`, `docs/DESIGN.md` | — | 설계 문서로 이어짐 |
| 2026-12-08 03:32 | `superpowers:writing-plans`(플러그인 스킬, Skill 도구로 부름) | 구현 계획 작성 | `docs/PLAN.md` | — | 과제 0~14 계획으로 씀 |
| 2026-12-09 04:14 | `superpowers:executing-plans`, `superpowers:test-driven-development`(플러그인 스킬, Skill 도구로 부름) | 계획대로 과제를 차례로 하고, 시험을 먼저 써서 실패를 본 뒤 구현 | 과제 1~11의 커밋 | — | 과제마다 RED→GREEN을 증거로 남김(E09, E10, E12, E16) |
| 2026-12-10 15:30~15:38 | `db-test`(프로젝트 스킬) — **Skill 도구로 부르지 않고 본 대화가 `SKILL.md` 절차를 읽어 직접 따라 함** | 마이그레이션 007 적용 뒤 DB 시험 01~07 실행(01~04는 스킬에 적은 방식대로 묶어 실행) | `docs/evidence/raw/E12-review-fixes-tdd.md` | — | 94·37·27·13개 모두 통과. 정식으로 부르지 않은 것과 이 줄을 빠뜨린 것은 E17에 기록 |
| 2026-12-10 15:16~16:44 | `evidence`(프로젝트 스킬) — **Skill 도구로 부르지 않고 본 대화가 `SKILL.md` 규칙을 따라 직접 기록하고 `capture.ps1`을 직접 실행함** | 증거 E12~E16 원문 기록, INDEX 갱신, 클로드 창 캡처(E15-2) | `docs/evidence/` | — | 위와 같음(E17) |
| 2026-12-10 17:13 | security-reviewer(서브에이전트) | 과제 9~11 서버·화면 코드(proxy, 서버 액션, 로그인 돌아올 주소, 출제자 칸의 정답·자료 노출, 비밀 키 import 경로) 보안 검토 | `docs/review/security-review-02-app.md` | 보통 1(로그인 돌아올 주소를 요청 헤더로 만듦), 낮음 4. 정답·자료·비밀 키 노출 없음 | 사용자 결정 전(이 줄을 적을 때). 결정은 2026-12-11 00:2x·01:0x KST, `security-review-02-app.md` 끝 「사용자 결정」(2026-12-14 기록 보완) |
| 2026-12-10 17:27 | `task-report`(커스텀 명령어, Skill 도구로 부름. 인자 11) | 과제 11 5항목 보고. 체크 항목마다 실제 확인 여부를 가려 쓰게 함 | (대화 보고) | 11-1~11-3과 11-4의 응시자 부분은 미확인으로 씀 | 형식 그대로 따름 |
| 2026-12-11 00:31 | `superpowers:test-driven-development`(플러그인 스킬, Skill 도구로 부름) | 보안 리뷰 2 지적 1·2번 고침을 시험 먼저 | `tests/unit/login-safety.test.ts`, `lib/site-url.ts`, `lib/login-error.ts` | — | 6개 RED(모듈 없음) → GREEN, 전체 20/20 |
| 2026-12-11 00:35 | security-reviewer(서브에이전트) | 1·2번 고침을 고친 대화와 분리해 재검토 | `docs/review/security-review-03-fix-check.md` | 1·2번 해결. 새 문제 보통 1(미리보기·맞춤 도메인 로그인 깨짐), 낮음 2, 시험 빈틈 | 사용자 결정 전(이 줄을 적을 때). 결정은 2026-12-11 01:0x KST A·B·C 모두 받아들임(`security-review-03-fix-check.md` 「사용자 결정」), 처리는 E19(2026-12-14 기록 보완) |
| 2026-12-11 00:44 | `evidence`(프로젝트 스킬, Skill 도구로 부름) | 보안 리뷰 3 A·B·C 고치기 전 재현 출력 저장과 클로드 창 캡처 | `docs/evidence/raw/E19-review3-login-url.md`, `img/20261211-0044_E19-1-…png` | 캡처에 터미널이 찍히지 않음(창 캡처 한계), 대신 명령 출력 원문을 주 증거로 씀. 캡처에서 영어 중간 안내를 발견 | 스킬 순서대로 원문 먼저 |
| 2026-12-11 00:51 | `superpowers:test-driven-development`(플러그인 스킬, Skill 도구로 부름) | 과제 12 AI 초안: parseDraft·requestDrafts 시험 먼저 | `tests/unit/draft.test.ts`, `lib/ai/draft.ts` | — | RED(모듈 없음) → GREEN 10/10, 전체 34/34 |
| 2026-12-11 00:53 | security-reviewer(서브에이전트) | 과제 12 AI 초안 변경(커밋 전) 보안 검토: 키 유출, origin, 남의 대회, 비용 | `docs/review/security-review-04-ai-draft.md` | 치명·높음 없음. 보통 2(DB 함수로 origin='ai' 직접 가능, AI 비용 한도 없음), 낮음 2(server-only 없음, 개수·길이 상한) | 사용자 결정 2026-12-11: 일부 받아들임, 처리는 문서 끝 「처리」(E21) |
| 2026-12-11 00:53 | ai-integration-specialist(서브에이전트, 처음 씀) | 과제 12 OpenRouter 요청 형식·모델·실패 처리·프롬프트 검토 | `docs/review/ai-review-01-draft.md` | require_parameters·max_tokens 빠짐, 시간 초과가 Vercel 제한보다 길 수 있음, 저장 막힘 때 안내 빠짐, 근거 복사 지시 보강 | 사용자 결정 2026-12-11: 일부 받아들임, 처리는 문서 끝 「처리」(E21) |
| 2026-12-11 01:07 | `superpowers:test-driven-development`(이 차례 앞에서 부른 스킬을 이어 따름, 새로 부르지 않음) | 검토 지적 고침을 시험 먼저 | `tests/unit/draft.test.ts` | — | RED 7개(1개는 이미 되던 동작) → GREEN 18/18, 전체 42/42 |
| 2026-12-11 01:04 | Context7(MCP, `/vercel/next.js` v16) | 서버 액션 실행 시간을 페이지 `maxDuration`으로 정하는 법 확인 | (E21) | 「서버 액션은 페이지의 maxDuration을 따름」 | 그대로 적용, 빌드로 확인 |
| 2026-12-11 01:05~01:07 | 사용자 터미널 탭(run_in_terminal) | 과제 12 고치기 전·후 같은 재현 스크립트를 `git log -1`과 함께 실행 | `raw/E21-evidence-ai-draft.mjs` | 고친 뒤 첫 실행은 server-only를 맨 node가 못 찾아 멈춤 → 스크립트에 Next와 같은 연결을 넣음 | 출력 원문을 E21에 |
| 2026-12-11 01:29 | Supabase MCP(`execute_sql`, 읽기만) | 사용자 화면 확인 뒤 AI 초안의 origin·승인 상태를 DB에서 대조 | `raw/E23-task12-user-check.md` | AI 초안 3개 origin='ai', 2개 승인, 「가장」 문항은 판단 기준 비어 미승인 | 화면 결과와 같음 |
| 2026-12-11 01:29 | `task-report`(커스텀 명령어, Skill 도구로 부름. 인자 12) | 과제 12 5항목 보고. 체크 항목마다 실제 확인 여부를 가려 씀 | (대화 보고) | 12-1~12-4 확인, 12-5 커밋은 사용자 지시 기다림 | 형식 그대로 따름 |
| 2026-12-11 00:32 | Context7(MCP, `/websites/vercel`) | 보안 리뷰 2 지적 1번: Vercel 시스템 환경 변수(`VERCEL_PROJECT_PRODUCTION_URL` 등) 형식 확인 | `lib/site-url.ts` | 「https:// 없이 주소만 줌」 | 그대로 반영 |
| 2026-12-11 00:33 | 앱 안 브라우저(MCP `Claude_Browser`) | 보안 리뷰 2 지적 1·2번 고친 뒤 화면 확인: `/login?error=` 코드별 문구, 깃허브 로그인 이동 주소의 `redirect_to` | (보고, `security-review-02-app.md`) | 정해 둔 코드만 문구가 보이고, 돌아올 주소는 localhost 고정 값 | — |
| 2026-12-11 00:44, 00:46 | 사용자 터미널 탭(run_in_terminal) | 보안 리뷰 3 A·B·C 고치기 전·후 같은 재현 스크립트를 `git log -1`과 함께 실행 | `raw/E19-review3-login-url.md`, `raw/E19-evidence-site-url.mjs` | 고치기 전 B1~B3 재현, 고친 뒤 오류·정리됨 | 출력 원문을 E19에 |
| 2026-12-11 00:45 | `superpowers:test-driven-development`(00:32에 부른 스킬을 이어 따름, 새로 부르지 않음) | 보안 리뷰 3 A·B·C 고침을 시험 먼저 | `tests/unit/login-safety.test.ts` | — | RED 3개(우선순위·`__proto__` 시험은 이미 통과) → GREEN 10/10, 전체 24/24 |
| 2026-12-11 00:46 | 앱 안 브라우저(MCP `Claude_Browser`) | 보안 리뷰 3 고친 뒤 화면 확인: `/login?error=__proto__`·`constructor`, 깃허브 로그인 `redirect_to` | (E19 「다.」) | 이상한 코드는 문구 없음, 돌아올 주소 정상 | — |
| 2026-12-11 00:49~00:50 | 앱 안 브라우저(MCP `Claude_Browser`, PDF 보기) | 과제 12 공고(12/4 PDF) 5·6·8쪽 읽기. `pdftotext`는 한글을 못 뽑고 Read는 pdftoppm이 없어 브라우저로 쪽을 확대해 읽음 | (E21 판단 근거) | 2.5절·`ai-draft`는 이전 판과 같음, 길이·개수 규칙 없음 | — |
| 2026-12-11 00:51 | Context7(MCP, `/websites/openrouter_ai`) | OpenRouter chat completions 요청 형식과 structured outputs(`response_format` json_schema) 확인 | `lib/ai/draft.ts` | 주소·헤더·스키마 형식 | 그대로 반영 |
| 2026-12-11 00:53 | 앱 안 브라우저(MCP `Claude_Browser`) | 과제 12 화면 확인을 하려 했으나 앱 안 브라우저가 로그인되어 있지 않음(비밀번호는 클로드가 넣지 않음) | `docs/checks/task12-user-check.md` | 화면 확인은 사용자 확인으로 넘김 | — |
| 2026-12-11 01:21 | `evidence` 스킬의 `capture.ps1`(Skill 도구로 다시 부르지 않고 절차를 따름) | E22 클로드 창 캡처(잘못된 안내와 사용자 지적) | `img/20261211-0121_E22-2-…png` | — | — |
| 2026-12-11 02:24 | 앱 안 브라우저(MCP `Claude_Browser`, PDF 보기) | 과제 13 시작 전 공고 PDF 4·7쪽(응시 규칙 12/4 추가분) 다시 읽기 시도 | — | 칸이 좁아 확대 읽기가 안 됨. 과제 12 때 확대해 본 같은 쪽 화면(이 대화에 있음)으로 대조 | — |
| 2026-12-11 02:24 | Supabase MCP(`execute_sql`, 읽기만) | 과제 13 시험에 쓸 계정·대회 현황(역할·표시 이름·대회 수만, 이메일은 안 봄) | (대화 보고) | 프로필은 출제자 1개뿐, 응시자 계정 없음 | 사용자가 채점용 5개를 지금 만들기로 결정 |
| 2026-12-11 02:30 | Supabase MCP(`execute_sql`, 쓰기: 시험 데이터) | 사용자 결정대로 「시험용 대회2」(id 211042b2-…, 2분 뒤 시작·8시간, 자료 5문장)와 승인 문항 5개를 SQL로 바로 넣음(앱 화면을 거치지 않음) | (PLAN 과제 13 결정) | 넣기 성공(트리거가 막지 않음: 시작 전에 넣음) | 12/15 09시 전 정리 대상(뒤에 E33에서 「마감 전에 사용자가 정함」으로 바로잡음. 2026-12-14 DB에 남아 있음. 2026-12-14 기록 보완) |
| 2026-12-11 02:30 | `superpowers:test-driven-development`(플러그인 스킬, Skill 도구로 부름) | 과제 13 응시 화면 순수 함수 시험 먼저 | `tests/unit/attempt.test.ts`, `lib/attempt.ts` | — | RED(모듈 없음) → GREEN 8/8, 전체 50/50, tsc·lint 0 |
| 2026-12-11 02:33 | `next typegen`(Bash) | 새 경로(my, leaderboard)의 `PageProps` 타입이 없어 tsc 오류 5개 → 라우트 타입 다시 만듦 | `.next/types` | tsc 0 | — |
| 2026-12-11 02:43 | `next build`(Bash) | 과제 13 화면을 더한 뒤 빌드 확인 | — | 성공, 새 경로 attempt·my·leaderboard 생성 | — |
| 2026-12-11 02:43 | Supabase MCP(`execute_sql`, 쓰기) | 사용자가 대시보드에서 만든 채점용 계정 5개(공고 4.2절)에 `qz_profiles` 행(표시 이름·역할)을 넣고 확인 | (대화 보고) | 5개 모두 이메일 확인됨, 출제자1·2 setter, 응시자1~3 player | — |
| 2026-12-11 02:43 | 앱 안 브라우저(`preview_start` next-dev, `show_pane`) | 개발 서버를 켜고 브라우저 칸을 사용자 화면에 띄움(사용자가 응시자1로 로그인하도록) | — | 대회 목록에 시험용 대회2가 「진행 중」으로 보임 | — |
| 2026-12-11 02:45 | 앱 안 브라우저(navigate·javascript_tool·click·screenshot) | 응시자1로 13-1~13-4 시험: 응시 시작, 한 화면 문항, 이탈 기록(visibilitychange+blur 이벤트를 JS로 보냄), 새로 고침 이어 풀기, 제출, 내 답안, 순위표, 11-4 | E25, E26 | 제출 뒤 result가 사라지는 오류 발견(E25), 나머지 통과 | 사용자에게 보고, 고치기 전 커밋 지시 기다림 |
| 2026-12-11 02:50 | Context7 MCP(`query-docs`, Next.js 16) | E25 원인 확인: 서버 액션의 `refresh()`가 지금 경로를 다시 그리는지, 안 부르면 다시 그리지 않는지 | `raw/E25-submit-result-gone.md` | 문서로 맞음. 쿠키를 바꿔도 다시 그려진다는 점도 알게 되어 겹 방어를 더함 | 받아들임 |
| 2026-12-11 02:50 | `superpowers:test-driven-development`(이어 따름) | E25 고침 시험 먼저 | `tests/unit/attempt-actions.test.ts`, `tests/unit/attempt.test.ts` | RED 3(refresh 1번 불림 2, 함수 없음 1) → GREEN, 전체 53/53, tsc·lint 0, 빌드 성공 | — |
| 2026-12-11 02:57 | 앱 안 브라우저 + Bash 백그라운드 대기(`sleep 320`) | 응시자2로 지각 시험: 응시 시작(02:56 KST, 남은 4:58), 대회 화면으로 나가 「이어 풀기」 확인, 5분 20초 기다림, 다시 들어가 제출 | E27 | 문항 남음·「지각」 result·0점·순위표 제외 확인. 시험 스크립트 답 고르기 실수 1건(영향 없음) | — |
| 2026-12-11 03:06 | 앱 안 브라우저(navigate·javascript_tool·click·screenshot) + Supabase MCP(`execute_sql`, 읽기) | 응시자3으로 제때 제출(E25 고친 뒤 확인), 순위표·DB 대조 | E25 | 「제출: 답안을 냈음. 내 점수 5점」 남음, 순위표 1 응시자3 5 9 / 2 응시자1 4 33 | — |
| 2026-12-11 03:08 | 앱 안 브라우저(navigate·javascript_tool·screenshot) | 출제자로 대회 화면 표지·응시 목록 `leave-count` 확인 | E28 | 2·0·1, DB와 같음 | — |
| 2026-12-11 03:08 | curl(Bash, 쿠키 없음) | 13-5 외부인으로 첫 화면·대회·순위표 요청 | E28 | 셋 다 200, 순위표 숫자만, 대회 화면에 응시 단추 없음 | — |
| 2026-12-11 03:19 | 서브에이전트 `security-reviewer`(백그라운드) | 과제 13 보안 리뷰: 공개 전 정답·남의 답안 노출, 남의 응시 조작, 점수·지각·시간 조작, 비밀 키 | `docs/review/security-review-05-player.md` | 높음·중간 0, 낮음 3, 미확인 2는 클로드가 execute_sql·공고로 확인 | S1 받아들임, S2·S3 안 받아들임(사용자 동의, 이유는 리뷰 문서) |
| 2026-12-11 03:19 | 서브에이전트 `qa-engineer`(백그라운드, 처음 씀) | 과제 13 QA 리뷰: 채점 표지·문구, 이탈 로직, 남은 시간, 오류 경로, 시험 빈틈 | `docs/review/qa-review-01-player.md` | 중간 3, 낮음 6, 시험 빈틈. 클로드가 코드로 모두 확인 | Q1~Q7 받아들임, Q8·Q9 안 받아들임(사용자 동의, 이유는 리뷰 문서) |
| 2026-12-11 03:21 | Supabase MCP(`execute_sql`, 읽기) | 보안 리뷰 미확인 항목: qz_ 함수의 anon 실행 권한 | security-review-05 | 외부인 허용은 qz_contest_view·qz_leaderboard 둘뿐 | — |
| 2026-12-11 03:21 | `/task-report 13`(프로젝트 스킬) | 과제 13 5항목 보고 | (대화 보고) | 사용자가 권함대로 처리하기로 함 | — |
| 2026-12-11 03:44 | `superpowers:test-driven-development`(이어 따름) | 리뷰 받아들인 Q1~Q7·S1 시험 먼저 | `tests/unit/attempt.test.ts` | RED 11 → GREEN 17/17, 전체 61/61 | — |
| 2026-12-11 03:44 | `db-test` 스킬 + Supabase MCP(`execute_sql`) | 새 DB 시험 08 RED(함수 없음) → 적용 뒤 5/5, 바꾼 qz_get_attempt를 쓰는 05 다시 37/37 | `supabase/tests/08_server_time.sql` | 통과 | — |
| 2026-12-11 03:44 | Supabase MCP(`apply_migration`) | 008_server_time 적용(qz_get_attempt에 server_now, qz_server_now 추가) | `supabase/migrations/008_server_time.sql` | 성공 | — |
| 2026-12-11 03:44 | Supabase MCP(`execute_sql`, 쓰기: 시험 데이터) | 정답 공개 확인용 「시험용 대회3」(03:49~03:55 KST, 공개 04:00)과 승인 문항 5개를 SQL로 넣음 | (대화 보고) | 성공 | 12/15 09시 전 정리 대상(뒤에 E33에서 「마감 전에 사용자가 정함」으로 바로잡음. 2026-12-14 DB에 남아 있음. 2026-12-14 기록 보완) |
| 2026-12-11 03:50 | 앱 안 브라우저(navigate·click·javascript_tool·screenshot·tabs_create·tabs_close) + Supabase MCP(`execute_sql`, 읽기) | 리뷰 고친 뒤 화면 확인(틀린 id, 시작 전 막힘, 남은 시간 대 DB 시각, 두 탭 잠금, 제출 result), 사용자 요청으로 남은 화면 캡처 4장 | E26, E29 | 모두 기대대로 | — |
| 2026-12-11 04:00 | Bash 백그라운드 대기(`sleep`) + 앱 안 브라우저 | 대회3 시작·정답 공개 시각까지 기다린 뒤 내 답안 확인 | E30 | 공개 뒤 정답 칸 5개 | — |
| 2026-12-11 04:00 | Bash(git·grep) | 완료 보고 전 문서 점검: 문서에 적힌 커밋 번호가 실제로 있는지, 「예정·기다림」 남은 곳, 막연한 커밋 칸 | PLAN, INDEX, E27, AGENT-LOG, E20 | 막연한 커밋 칸 2곳, 기다림 1곳, PLAN 13-6 빠진 커밋 고침. 영어 중간 안내 5번 재발을 E20에 적음 | — |
| 2026-12-11 04:02 | Bash(grep·sed, 읽기만) | 사용자 질문 「남은 일이 배포뿐인가」에 답하려고 PLAN 과제 14, 미룬 일 메모, 공고 3.2·4.1절 제출물 확인 | (대화 보고) | 배포 말고도 사용자 할 일(Vercel·Redirect URL·병합 결정·공개 전환·보고서·대화 기록 zip·저장소 zip)과 클로드 할 일(14-2·14-4~14-7, 정리) 있음 | — |
| 2026-12-11 04:05 | Bash(git) | 사용자 지시로 `feat/quiz-app`을 main에 빠른 병합(--ff-only)하고 origin main에 올림. 올리기 전 추적 파일에서 비밀 파일·키 모양 검색(없음) | — | `da70057..7a46293 main -> main` | 태그는 아직 안 올림 |
| 2026-12-11 04:24 | Playwright MCP(navigate·evaluate·click·take_screenshot) + evidence 스킬 캡처 | 배포 앱을 외부인으로 시험(첫 화면, build-sha, 대회 화면 출제자 표지 없음, 순위표) | E31 | 로컬과 같음, 이메일 없음 | — |
| 2026-12-11 04:29 | Supabase MCP(`execute_sql`, 읽기) | 배포 앱 깃허브 로그인 뒤 어떤 계정인지 확인(provider·역할만, 이메일 안 봄) | E31 | 과제 9 때 만든 역할 없는 github 계정 → 역할 선택 화면이 맞음 | 사용자가 역할을 고르지 않기로 함 |
| 2026-12-11 04:29 | Supabase MCP(`execute_sql`, 쓰기) | 배포 시험용 「시험용 대회4」 만듦(대회3 문항 5개 복사, 04:36 시작) | E31 | 만들어짐 | 12/15 정리 대상(뒤에 E33에서 「마감 전에 사용자가 정함」으로 바로잡음. 2026-12-14 DB에 남아 있음. 2026-12-14 기록 보완) |
| 2026-12-11 04:42 | Playwright MCP(navigate·click·tabs·evaluate·screenshot) + Supabase MCP(`execute_sql`, 읽기) | 배포 앱 응시자 시험: 시작 전 막힘, 응시 시작, 실제 탭 전환 이탈, 마감 뒤 지각 제출, DB 대조 | E31 | Playwright 창은 탭을 바꿔도 이벤트가 안 와 이탈을 잴 수 없음 → 사용자 보통 크롬에서 화면 4 = DB 4 확인. 지각 0점 | — |
| 2026-12-12 00:42 | 앱 안 브라우저(PDF 열기·zoom) | 사용자 질문으로 12/4판 공고 PDF 1쪽 1.1절 「마감」 확인 | E33 | 마감 뒤 저장소·Vercel·Supabase 변경 금지 → 클로드가 정한 「12/15 09:00 전 정리」가 틀림 | 사용자 지적, PLAN·메모 고침 |
| 2026-12-12 00:42 | Supabase MCP(`execute_sql` 바꾸기 전 확인·RED·GREEN·뒤 조회, `apply_migration` 009) + Playwright MCP(외부인 별도 탭) | 외부인의 qz_contests 읽기를 4개 열로 줄임(공고 3.3절 4번 「접근 설정을 바꾼」 장면) | E32 | 시험 09 3/6 → 6/6, 배포 외부인 화면 그대로. DB 시험 01은 시험 데이터 때문에 2개 실패(009와 무관) | 01 시험 고칠지 사용자 결정 |
| 2026-12-12 00:56 | (사용자 캡처 정리) | 사용자가 펼쳐 찍은 MCP 대화 화면 4장과 클로드 오류(E33) 대화 화면 3장을 증거 폴더로 옮기고 기록 | E31·E32·E33 | 공고 3.3절 4번 대화 화면 3가지 모두 갖춤 | — |
| 2026-12-12 01:16 | Context7(Next.js 16 next/font) + Playwright MCP(바꾸기 전 배포 화면) + 앱 안 브라우저(바꾼 뒤 로컬 화면, 응시 화면 견본) + Supabase MCP(로그인 확인 조회) | 화면 디자인 | E34 | 표지 그대로, 시험·빌드 통과 | 글꼴 사용법 그대로 씀 |
| 2026-12-12 01:54 | Supabase MCP(시험 계정 이름 update 1행, 함수 권한 조회) + Playwright MCP(배포 23개 화면 표지 점검, 외부인·응시자 별도 탭, 고친 뒤 로컬 외부인 확인) + 앱 안 브라우저(출제자 응시 목록, 내 답안 견본) + pymupdf(공고 PDF 쪽 그림) | 과제 14-4 표지 점검, 외부인 응시 목록 막힘 고침, 내 답안 디자인 | E35·E36 | ② 줄 정상, 「실패」→「막힘」 GREEN 69/69 | 점검에서 찾은 문제는 사용자에게 알리고 지시 뒤 고침 |
| 2026-12-12 01:23 | Bash(git) | 사용자 지시 「병합하고 올려」로 디자인 1차를 main에 빠른 병합하고 origin main에 올림. 같은 때 `feat/quiz-app`도 origin에 올림(사용자가 시키지 않은 것, 사용자에게 알림) | E34 | `7a46293..44142a2 main -> main` | — |
| 2026-12-12 01:31 | 앱 안 브라우저(바꾼 뒤 로컬 화면) | 사용자 요청 「대학생이 써도 유치하지 않게」 디자인 2차(570452b) | E34 | 표지·문구 그대로, 시험·빌드 통과 | 사용자가 2차를 고름 |
| 2026-12-12 01:32 | Bash(git) + Playwright MCP(배포 화면) | 사용자 지시 「커밋하고 올려」로 main에 올리고 배포 화면 확인. 확인 중 대회1의 AI 초안 3개 발견해 보고 | E34 | `44142a2..fddc027`, build-sha 확인 | 초안은 사용자가 만든 것, 정리 때 지움 |
| 2026-12-12 02:07 | Bash(git) + Playwright MCP(외부인·응시자1·테스트출제자 3개 탭, 표지 점검 24개 화면) | 사용자 지시 「main에 병합하고 올려 배포 앱에서 확인」 | E36 | `fddc027..21c3d61`, 외부인 응시 목록 막힘, 내 답안 디자인, ② 줄 정상 | — |
| 2026-12-12 02:26 | 스킬 db-test(all) + Supabase MCP(함수 권한·시험 데이터 조회) + Playwright MCP(외부인 탭에서 시험 코드 시험 실행, 가짜 키) | 과제 14-5 준비 | E37 | DB 시험 182/182. 묶음 코드가 시험 줄 1개를 빠뜨린 것을 보내기 전에 찾아 고침. 번들에 공개 키가 없어 키 입력 방식으로 바꾸고 거짓 통과 막는 기준 요청 더함 | 받아들임 |
| 2026-12-12 02:33 | (사용자 실행·캡처 정리) | 사용자가 배포 앱 콘솔에서 외부인·테스트출제자·응시자1·출제자1로 직접 요청 시험 실행(02:28~02:32), 캡처 4장을 증거 폴더로 옮기고 출력 글 옮겨 적음 | E37 | 뚫림 0. 시험 코드 탓에 다른 까닭으로 먼저 막힌 3가지는 대회5에서 다시 확인 | — |
| 2026-12-12 02:43 | Bash(tsc·eslint·vitest) + Supabase MCP(`get_advisors` security) + 서브에이전트 `security-reviewer`(백그라운드) | 사용자 「더 확인할 것 없어?」: 12/11 과제 13 뒤로 안 한 보안 검토(마이그레이션 009, 응시 목록 막힘, 디자인, 시험 코드)와 기록 점검 | E37 | tsc 0, vitest 69/69, Supabase 경고는 의도한 SECURITY DEFINER 20건과 유출 비밀번호 보호 꺼짐 1건. 기록 점검에서 작성 시각을 미래(02:40·02:50)로 적은 클로드 실수를 찾아 고침 | 보안 검토 6: 높음 0·중간 0·낮음 3(시험 코드 쓰기 요청 경고, 뚫릴 때 본문 출력, 009 주석 줄 번호) → `docs/review/security-review-06-after-task13.md`, 고치지 않고 사용자에게 보고 |
| 2026-12-12 02:46 | Supabase MCP(`execute_sql` 쓰기) | 사용자 지시 「대회5 만들어」로 시험용 대회5(02:50~03:00, 대회4 자료·승인 문항 5개 복사) 만듦 | E38 | 만들어짐 | 마감 전 정리 대상 |
| 2026-12-12 02:50 | Playwright MCP(player 탭 응시자1, 표지 점검 코드) + Supabase MCP(DB 대조) | 배포 앱 응시 중 화면 점검(시작·표지·새로 고침·제출·다시 제출·공개 전 내 답안) | E38 | 모두 통과. 새로 고침 2번이 이탈 2번으로 셈, 응시 화면 `<main>` 2개 발견 | 고치지 않고 사용자에게 보고 |
| 2026-12-12 02:53 | (사용자 실행·캡처) | 사용자가 크롬 콘솔에서 `direct-request-running.js` 실행: 응시자1(R05·R09), 테스트출제자(R04) | E38 | 3가지 모두 막힘 | — |
| 2026-12-12 02:57 | Playwright MCP(player 탭에 사용자가 테스트출제자로 로그인) | 진행 중 대회 출제자 화면 단추 숨김, 응시 목록 leave-count | E38 | 단추 0개, leave-count 2 = DB | 첫 탭이 응시자1이라 한 번 헛돌림 |
| 2026-12-12 03:08 | Bash(python으로 보낸 \u 코드 풀기, grep) + evidence 스킬 캡처 + 대화 기록에서 사진 꺼내기 | 사용자 질문 「대회에 오타가 생기는 이유」: 원인 찾기와 검증 사례 기록 | E39 | 「회」 코드를 틀리게 적음. 파일 영향 0건. 메모리에 남긴 뒤에도 2번 같은 방식을 씀 | 사용자 지시로 검증 사례로 남김 |
| 2026-12-12 03:03 | vitest(시험 먼저) + 직접 고침 + tsc·eslint·build | 사용자 지시 「고쳐(증거 먼저)」: 새로 고침을 이탈로 세지 않게 | E38 | RED 5개 → 74/74, tsc·lint 0, 빌드 성공 | 점검용 임시 파일(.playwright-mcp) lint 오류로 지움 |
| 2026-12-12 03:12 | Supabase MCP(시험용 대회6 만듦) + 앱 안 브라우저(로컬, 사용자가 응시자1 로그인) | 고친 코드로 새로 고침·주소 이동·탭 전환 이탈 확인 | E38 바 | 새로 고침 0, 주소 이동 +1, 탭 전환 +1, DB 2 | 대회6은 마감 전 정리 대상 |
| 2026-12-12 03:18 | Bash(git push) + Playwright MCP(첫 탭 응시자1) + Supabase MCP | 사용자 지시 「푸시하고 배포해」: bae5c31 push, 배포 앱에서 새로 고침 확인 | E38 바 | 배포 sha bae5c31, 새로 고침 2번 뒤에도 4번 = DB 4 | 로컬 확인 뒤 2번 더 세진 까닭은 가리지 못함 |
| 2026-12-12 03:23 | Playwright MCP(첫 탭 응시자1) + grep | `<main>` 겹침 고치기 전 증거: 배포 앱 세 화면 main 개수와 캡처 | E40 | 세 화면 모두 main 2개 | 사용자 결정 3개 기록(보안 검토 4·5 수용, 6 미수용, 유출 비밀번호 막기 안 켬) |
| 2026-12-12 03:40 | vitest(시험 먼저) + 직접 고침 + node 표본 시험 + 앱 안 브라우저(로컬 배치 비교) | `<main>` 겹침 고침, 점검 코드 4·5번 고침 | E40 | RED 1 → 76/76, 빌드 성공. 로컬 배치 비교는 화면이 「불러오는 중」 상태로 재져 쓸 수 없음 | 커밋+push 한 명령이 권한 검사에 막힘, push는 승인 기다림 |
| 2026-12-12 03:33 | Bash(git push, 사용자 승인) + Playwright MCP + Python(PIL 픽셀 비교) | main 겹침 고침 배포 확인 | E40 라 | 세 화면 main 1개, 표지 그대로, 다른 픽셀은 빌드 번호·이탈 횟수 줄뿐 | — |
| 2026-12-12 03:37 | Supabase MCP(`execute_sql`, 카탈로그 읽기만) + Python(대화 기록에서 결과 꺼내기·마이그레이션과 이름 대조) | 14-6 `db/schema.sql` 내보내기 | PLAN 14-6 | 1,050줄, 원문과 같음, 마이그레이션과 이름 모두 일치 | 다시 실행 시험은 못 함 |
| 2026-12-12 03:45 | Bash(공고 PDF 읽기, grep으로 코드 대조) + 직접 작성 | 14-7 README.md 작성 | PLAN 14-7 | 72줄. 코드와 다른 곳 3군데(단추 이름, 환경 파일, 기본 모델)를 대조해 고침 | — |
| 2026-12-12 03:47 | grep(`env.` 꼴 다시 찾기) + 코드 대조 + Playwright MCP(외부인 탭, 응시자1로 로그인돼 있어 화면 확인은 못 씀) | 사용자 검토 3가지로 README 고침 | E41 | 외부인 3줄, 빈 답 제출 문구, SITE_URL 더함 | 커밋 전 초안이라 고치기 전 커밋 없음 |
| 2026-12-12 23:28 | Supabase MCP(`execute_sql`, 읽기만) + vitest·tsc·eslint | 과제 14 보고 전 확인: 채점용 계정 5개, 남은 시험 데이터 | PLAN 14-1~14-3 | 계정 5개 모두 공고 표와 같음. vitest 76/76, tsc·lint 0 | PLAN 체크가 빠져 있던 3줄을 근거와 함께 체크 |
| 2026-12-12 23:31 | Playwright MCP + Supabase MCP(읽기·되돌리는 시험) + vitest·tsc·eslint·npm audit·build | 공고 19쪽 최종 대조와 배포 앱 외부인 점검 | E42 | 고칠 문제 5, 사소한 문제 4 | 사용자가 하나씩 정함 |
| 2026-12-12 23:53 | Supabase MCP(`apply_migration`, `execute_sql`) + TDD(시험 먼저) | 빈칸 문자 승인 우회와 글자 수 제한 고침 | 마이그레이션 010, DB 시험 10 | 실패 17/25 → 25/25, 02~04 55/55 | — |
| 2026-12-12 23:57 | vitest + Playwright MCP(로컬) | 없는 대회 순위표 안내, README·DESIGN 고침 | E42 | 79/79, 화면 4가지 확인 | — |
| 2026-12-13 00:07 | Supabase MCP + vitest + Context7(Next.js 헤더 문서) | 보안 헤더, DB 전체 회귀, schema.sql 대조 | E43 | 80/80, 207/207, 180개 항목 같음 | 첫 대조는 스크립트 오류로 함수가 모두 다르게 나와 고쳐 다시 함 |
| 2026-12-13 00:34 | Playwright MCP(배포 앱) + Supabase MCP(읽기) | 로그인 전체 흐름과 이탈 빈틈 확인 | E44 | 공고대로, 이탈 빈틈 2가지 확인 | 사용자 결정 대기(이 줄을 적을 때). 사용자가 2026-12-13 00:38 「빈틈 2가지 고쳐」로 정해 E45에서 고침(2026-12-14 기록 보완) |
| 2026-12-13 01:05 | vitest(시험 먼저) + 실제 Chrome·Edge 시험대(CDP) | 화면 이탈 빈틈 고침 | E45 | 93/93, 21가지 상황 맞음 | 다른 창이 앞으로 나와 섞인 측정은 다시 잼 |
| 2026-12-13 01:20 | 실제 Chrome(CDP) + Playwright + Supabase MCP | 배포 앱 이탈 기록 대조(응시 화면·출제자 화면·DB) | E46 | 세 곳 모두 일치 | 대회8은 시작해서 남음 |
| 2026-12-10 17:20 | `evidence`(프로젝트 스킬, Skill 도구로 부름) | E17 보강: 「qa-engineer로 비교했다」고 한 보고(실제는 cmp 직접 실행)를 증거로 남김 | `raw/E17-skill-use-not-logged.md` | — | — |
| 2026-12-10 17:45 | `superpowers:systematic-debugging`(플러그인 스킬, Skill 도구로 부름) | 과제 11 포도 문항 승인 때 사용자 화면에 「막힘」이 안 보인 원인 찾기 | `raw/E18-task11-setter-check.md` | DB는 막았고, result가 놓인 곳이 원인 | 0c3bc1a에서 고침(E18) |
| 2026-12-13 01:32~01:45 | Playwright MCP(출제자1 탭) + Supabase MCP(`execute_sql`, 읽기) | 시험용 대회9를 앱 화면으로 열고 문항 5개를 넣어 승인함. 사용자가 자기 크롬에서 직접 응시하는 동안 출제자 응시 목록을 약 1초마다 다시 읽고, 끝난 뒤 DB 조회 | E48 | 응시 화면 5번, 출제자 화면 5, DB 5 | — |
| 2026-12-13 01:50~01:58 | Supabase MCP(`execute_sql`, 읽기, 이메일 열은 읽지 않음) + curl(Bash, 쿠키 없음) | 사용자가 깃허브 계정으로 직접 응시한 결과를 DB와 순위표에 대조 | E49 | 점수 2점, 걸린 시간 12초가 DB·순위표와 같음 | — |
| 2026-12-13 02:01~02:02 | Supabase MCP(`execute_sql`, 쓰기) + Bash(curl, vitest, tsc, eslint, build) | 사용자 결정으로 시험용 대회1 삭제(첫 삭제는 DB 잠금이 막음, 트리거를 끄지 않고 승인 2개를 취소한 뒤 한 묶음으로 지움)와 앱 개발 마감 점검 | E50 | 93/93, tsc·eslint 0, 빌드 성공. 배포 첫 화면에서 대회1 사라짐 | — |
| 2026-12-14 18:12~18:31 | Bash(git, vitest, tsc, eslint, build, curl) + Supabase MCP(`execute_sql`·`list_migrations`·`get_advisors`, 읽기만) + 세션 목록(`list_sessions`) + 대화 기록(JSONL) 검색 | 사용자 요청으로 보고서를 뺀 제출 전 점검. 고치지 않고 찾은 문제만 보고 | E51 | 문제 C-1~C-18(E51 2절) | 사용자가 문서 수정 9건만 승인(2026-12-14) |
| 2026-12-14 20:11~20:20 | 스킬 `db-test`(pgTAP 207개를 Supabase MCP `execute_sql`로, `begin … rollback`) + Bash(vitest, tsc, eslint, build) + Supabase MCP(`execute_sql`, schema.sql 대조는 읽기만) + Playwright MCP(로그인하지 않은 배포 화면) | 사용자 요청으로 마감 전 필수 검증. 고치지 않고 결과만 보고 | E52 | DB 207/207, 단위 93/93, tsc·eslint·build 통과, schema.sql과 DB 같음, S01(인증 화면까지)·S13·S14·표지 점검 통과. 클로드의 순위표 시험 실수 1건(행을 기다리지 않음, 다시 실행) | 로그인이 필요한 확인은 사용자 몫 |

(위 7줄 가운데 앞 6줄은 2026-12-14 기록 점검에서 대화 기록의 실제 호출 시각과 대조해 더함. 그 6줄의 앞 2줄은 2026-12-10에 썼는데 이 표에서 빠졌던 것. 마지막 1줄(E52)은 2026-12-14 20:2x 실행 직후 적음)

(2026-12-11 00:32 Context7부터 01:21 `capture.ps1`까지 9줄은 2026-12-11 기록 점검에서 대화 기록의 실제 호출 시각과 대조해 더함. 표의 줄은 적은 순서라 시각 순서와 다름)

## 아직 쓰지 않은 것(2026-12-11 기록 점검 기준)

- 서브에이전트 product-manager, backend-developer, frontend-developer, qa-engineer: 맡긴 일 없음(qa-engineer는 E17에서 부른 적 없이 「활용했다」고 잘못 보고했던 것)
- Playwright MCP: 아직 안 씀(과제 14 배포 시험에서 씀)

(2026-12-14 덧붙임: 그 뒤 qa-engineer는 2026-12-11 03:19 과제 13 QA 리뷰에, Playwright MCP는 2026-12-11 04:24부터 씀. 마감까지 맡긴 일이 없는 것은 서브에이전트 product-manager, backend-developer, frontend-developer 3개임. 대화 기록의 Agent 호출로 확인)
