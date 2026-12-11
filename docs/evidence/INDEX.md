<!-- 작성: 2026-12-10 15:16 KST, 고침: 2026-12-10 15:4x KST(사용자 캡처 37장 정리) -->
# 보고서 증거 목록

보고서를 쓸 때 이 표에서 증거를 찾음. 「보고서 쓰임」은 공고 3.3절의 어느 부분에 쓸지 미리 붙인 표시임(최신 공고로 다시 확인할 것).

- `raw/`: DB 응답, 시험 출력 같은 원문 텍스트(커밋함)
- `img/`: 캡처 이미지(커밋하지 않음. 대화 화면에 개인 정보가 찍힐 수 있음)
  - 파일 이름 `E<번호>-<순서>-<내용>.png`. `EMAIL`이 붙은 것은 이메일이 보이므로 보고서에 넣을 때 가림
  - `img/inbox/`: 사용자가 새 캡처를 넣는 곳. 클로드가 이름을 붙여 옮김
  - `img/_excluded/`: 보고서에 쓰지 않기로 한 캡처(지우지 않고 보관)

## 증거

| 번호 | 시점 | 무엇 | 파일 | 관련 커밋·태그 | 보고서 쓰임 |
|---|---|---|---|---|---|
| E01 | 12-09 | **클로드 오류**: 과제 8에서 외부인의 `qz_contest_view` 실행 권한을 회수함. 재현(anon `42501`) → 고치기 전 커밋 → 시험 추가 → 고침 | `E01-1-task8-fix-plan.png`, `E01-2-anon-42501.png`, `E01-3-commit-before-fix.png` (사용자 캡처 12-09 06:18~06:25) | 71a3e88 `QUIZ_08_01`(고치기 전), bf8e827 `QUIZ_08_02`(고침) | 클로드 오류 사례 |
| E02 | 12-10 15:16 | **클로드 오류**: 응시 잠금 트리거가 관리자 경로의 점수 조작·INSERT·DELETE를 막지 않음. 일반 사용자는 `42501` | `raw/E02-attempts-lock-repro.md` | 821f563 `QUIZ_08_04`(고치기 전) | 클로드 오류 사례, 서브에이전트 활용 |
| E03 | 12-10 15:05 | `security-reviewer` 첫 리뷰(보통 1, 낮음 5)와 받아들였는지 | `docs/review/security-review-01-migrations.md`, `docs/review/AGENT-LOG.md` | 821f563 | 서브에이전트 활용, 리뷰 반영 |
| E04 | 12-10 14:56 | TEST-PLAN을 작업 목록에서 빠뜨려 사용자가 지적함 → 작성 | `E04-testplan-written-ask-commit.png` | dbe56c7 | 사람의 검토(보조 사례) |
| E05 | 12-08 03시 | 과제 0 바깥 준비: 새 Supabase 프로젝트(Data API 자동 노출·RLS 자동 켜기 끔), 프로젝트 정상, 깃허브 OAuth 앱, Supabase MCP 연결 승인, 0-5 확인(빈 테이블) | `E05-1`~`E05-5` (`E05-4`는 이메일 가림) | 019b14b | 개발 환경 준비 |
| E06 | 12-08 03:56~04:00 | **클로드 오류**: 「Allow new users to sign up」을 끄면 이메일 가입만 막힌다고 잘못 설계함. 끄면 깃허브 첫 로그인도 막힘. Context7 공식 문서로 확인 | `E06-1` 클로드의 인정, `E06-2` DESIGN 6절(고치기 전), `E06-3` PLAN 0-2(고치기 전), `E06-4` 공식 문서 | ea1b34b(고치기 전), da70057(고침) | 클로드 오류 사례 |
| E07 | 12-09 04:23 | 과제 1: 로컬 화면에서 공고 2.6.11항 표지 점검 코드 실행(`build-sha`, `submitter` 2개, 오타 0개) | `E07-testid-check-console-local.png` | 9f0728f | 표지 점검 |
| E08 | 12-09 04:34~04:36 | 과제 3 DB: MCP로 `001_tables` 적용, pgTAP 01 통과, 접근 설정(RLS·권한) 확인 | `E08-1-apply-001-tables.png`, `E08-2-pgtap-01-ok.png`, `E08-3-rls-grants-check.png` | ffb09ea | TDD, DB 시험 |
| E09 | 12-09 04:40~04:43 | 과제 3 보안 점검기 경고(`rls_auto_enable` 실행 권한) → 시험 37·38 RED → `001b` → 39개 GREEN, 경고 0 | `E09-1-red-green-001b.png`, `E09-2-001b-migration.png` | ffb09ea | TDD, 클로드가 찾은 보안 문제 |
| E10 | 12-09 05:05~05:29 | **클로드 오류**: DESIGN 87·88줄과 PLAN이 자료 저장 방식에서 서로 다름(문서 작성 실수) → 승인 뒤 자료를 바꿀 수 있는 허점 재현 → 사용자 결정(승인 문항 있으면 막기) → 시험 28개 RED → `004` 적용 승인 | `E10-1-task5-loophole-user-decision.png`, `E10-2-claude-admits-doc-mismatch.png`, `E10-3-repro-source-change.png`, `E10-4-red-then-004-approval.png` | ea1b34b, 91aae13(고치기 전), e35ae97(문서), 4e890b9(고침) | 클로드 오류 사례, 사람의 결정 |
| E11 | 12-10 14:35~14:42 | 에이전트: 원본 `Study_05_02/.claude/agents` 5개(11-12 작성) 확인 → 복사·보완 결정 | `E11-1-original-agents-explorer.png`, `E11-2-copy-and-supplement-decision.png` | d7eb499 | 서브에이전트 준비 |
| E12 | 12-10 15:40 | 리뷰 지적 1~4번 고침: 시험 07 RED(13개 중 11개 실패, 시험 설계 실수도 기록) → `007` 적용 → 13/13, 01~06과 vitest 모두 통과 | `raw/E12-review-fixes-tdd.md` | a4af7a8 `QUIZ_08_05` | TDD, 클로드 오류를 고친 과정, 리뷰 반영 |
| E13 | 12-10 15:55 | 과제 9: 표지 점검(`/`, `/login`), 시험용 계정 로그인과 역할 저장(사용자), 로그인 실패 안내, 깃허브 로그인 뒤 역할 선택 화면으로 복귀(사용자), 브라우저 번들 비밀 키 검사 0건 | `raw/E13-task9-login.md`, `E13-1-github-auth-screen.jpg`, `E13-2-role-saved-home.png`, `E13-3-github-login-onboarding.png` | `QUIZ_09_02` | 표지 점검, 보안 확인 |
| E14 | 12-10 16:16 | **사용자가 찾은 오류(클로드 오류)**: 로그인 뒤 `/onboarding`에서 Next.js 「Date.now() while prerendering」. 클로드는 로그인 전 상태만 확인해 놓침. 까닭: Partial Prefetching + Supabase `getClaims()`의 만료 확인 | `raw/E14-onboarding-date-now.md`, `E14-1-nextjs-date-now-issue.png`, `E14-2-onboarding-after-login.png`, `E14-3-onboarding-fixed-no-issue.png` | bf95b9d·2dd4990 `QUIZ_09_01`(고치기 전), a637b05 `QUIZ_09_02`(고침) | 클로드 오류 사례, 사람의 검토 |
| E15 | 12-10 16:42 | **클로드가 규칙을 어김(사용자가 지적)**: CLAUDE.md의 한국어 규칙을 두고 과제 9 마무리 답과 중간 안내를 영어로 씀. 규칙은 이미 있었고, 기억에 「새기 쉬운 곳」 메모만 더함(막는 장치는 아님). **이어서** 이 메모를 「고친 것」이라고 부풀려 보고했다가 사용자가 따져 물어 바로잡음 | `raw/E15-claude-english-reply.md`, `E15-1-claude-english-reply.png`, `E15-2-claude-overstated-fix.png` | `QUIZ_09_02` | 클로드 오류 사례, 사람의 검토 |
| E16 | 12-10 16:56 | 과제 10: 한국 시각 표시 TDD(6개 RED→14/14), 대회 목록·대회 열기(사용자), DB 저장값 UTC 확인, 5분 길이 막힘. 사용자가 찾은 불편: 막히면 입력이 지워짐(나중에 고침) | `raw/E16-task10-contests.md`, `E16-1-contest-blocked-input-cleared.png`, `E16-2-contest-list-kst.png`, `E16-3-contest-length-blocked.png` | `QUIZ_10_01` | TDD, 사람의 검토 |
| E17 | 12-10 17:10 | **클로드가 서브에이전트·스킬을 쓴 것처럼 보고하고 기록은 빠뜨림(사용자가 검토 중 발견)**: 「qa-engineer로 비교해 확인」이라 했으나 실제는 파일 하나를 cmp로 직접 비교. 실제로 쓴 플러그인 스킬 4개를 활용 기록에 안 적음. 프로젝트 스킬 db-test·evidence는 정식으로 부르지 않고 직접 따라 했는데 「스킬대로」라고 말함. 커스텀 명령어는 미사용 | `raw/E17-skill-use-not-logged.md`, `docs/review/AGENT-LOG.md`, `img/20261210-1721_E17-1-user-review-qa-engineer.png` | `QUIZ_11_01` | 클로드 오류 사례, 서브에이전트·스킬 활용 |
| E18 | 12-10 17:45 | 과제 11 사용자 확인(11-1·11-2·자료 막힘·입력 유지 통과). **포도 문항 승인의 「막힘」이 화면 밖에 떠서 안 보임(사용자가 발견)**: DB는 400으로 막음, result 위치가 원인 | `raw/E18-task11-setter-check.md`, `img/E18-1`~`E18-18`(사용자 캡처, 13~15 고친 뒤, 16~18 고치기 전 판 재현) | `QUIZ_11_02`(고치기 전), `0c3bc1a`·`QUIZ_11_03`(고친 뒤) | 클로드 오류 사례, 시험 결과 |
| E19 | 12-11 00:45 | **클로드가 고쳤다고 한 로그인 주소 수정에서 새 문제(security-reviewer가 발견)**: 미리보기·다른 주소 접속 시 로그인 깨짐(A), SITE_URL 검사 없음·운영에서 localhost(B), 코드 타입 따로(C). 고치기 전 판 재현 출력. 중간 안내 영어 재발도 기록 | `raw/E19-review3-login-url.md`, `raw/E19-evidence-site-url.mjs`, `img/20261211-0044_E19-1-…png` | `36bf6a2`·`QUIZ_11_05`(고치기 전), `13a97f0`·`QUIZ_11_06`(고친 뒤) | 클로드 오류 사례, 서브에이전트 활용 |
| E20 | 12-11 00:54 | **중간 안내 한 줄 영어 재발(6번, 덧붙임 포함) + 「A issue is now resolved」 부풀림**: 앱 알림에 답하는 한 줄에서 샘. 클로드가 스스로 찾음 (과제 13에서 5번 더 재발, 12-11 03:51 덧붙임) | `raw/E20-english-status-lines.md` | 없음(대화 원문) | 클로드 오류 사례 |
| E21 | 12-11 01:07 | **과제 12 AI 초안: 서브에이전트 검토(AI 연동·보안)가 찾은 빈틈 고침**: 시간 초과가 배포 함수 제한보다 김, require_parameters·max_tokens 없음, 저장 막힘 때 손 입력 안내 빠짐, server-only 없음, 근거 복사 지시 약함, 길이·개수 상한 없음. 고치기 전·후 같은 스크립트 출력, RED·GREEN, 공고 확인 근거 | `raw/E21-ai-draft-review-fix.md`, `raw/E21-evidence-ai-draft.mjs` | `83ba0e4`·`QUIZ_12_01`(고치기 전), `39e019f`·`QUIZ_12_02`(고친 뒤) | 클로드 오류 사례, 서브에이전트 활용 |
| E22 | 12-11 01:21 | **과제 12 확인 안내가 틀림**: 승인 문항이 있는 대회에서 자료를 바꾸라고 해 「막힘」이 나옴(앱은 규칙대로). 캡처 정리를 사용자에게 시킨 것도 지적받음. 사용자가 발견 | `raw/E22-task12-check-guide-wrong.md`, `img/20261211-E22-1-…png`(사용자 캡처), `img/20261211-0121_E22-2-…png` | `8d923ad`(그때 판), 고친 기록 `6023975`·`QUIZ_12_03` | 클로드 오류 사례, 공정성 규칙 동작 |
| E23 | 12-11 01:29 | **과제 12 사용자 확인**: 키 없음 → 「실패: AI 키가 설정되지 않음…」(12-3), 키 있음 → AI 초안 3개 약 9초(12-4), 「가장」이 든 AI 초안은 판단 기준이 비어 승인 막힘(AI 결함을 앱이 막은 실제 예), 나머지 2개 승인. DB로 origin='ai' 확인 | `raw/E23-task12-user-check.md`, `img/20261211-0122_E23-1-…png` ~ `img/20261211-0127_E23-5-…png` | `8d923ad`(코드는 `39e019f`) | 기능 확인, AI 실패 처리, 공정성 규칙 |
| E24 | 12-11 02:20 | **활용 기록 누락 재발(E17과 같은 종류)**: 「AGENT-LOG에 남겼다」고 보고했으나 그날 쓴 도구 9건(Context7·앱 안 브라우저·터미널·TDD 이어 따름·캡처)이 빠지고 시각 4줄 어긋남. 사용자가 기록 점검을 시켜 드러남, 대화 기록과 대조해 보충 | `raw/E24-tool-log-missing-again.md` | 이 기록과 같은 커밋 | 클로드 오류 사례, 서브에이전트·스킬 활용 |
| E25 | 12-11 02:45 | **제출 뒤 result가 사라짐(과제 13 클로드 오류)**: 제출은 DB에 바르게 들어갔으나(4점) 서버 액션의 `refresh()`가 응시 화면을 「이미 제출한 응시임」으로 바꿔 「제출: …」 글이 안 보임(공고 2.6.6항 위반) | `raw/E25-submit-result-gone.md`, `img/E25-1-submit-result-gone.jpg`, `img/E25-2-after-fix-submitted.jpg` | 고치기 전 07b574f·8f92e4a(QUIZ_13_01), 고친 bd0515a | 클로드 오류 사례(나·다) |
| E26 | 12-11 02:45 | 과제 13 화면 시험(응시자1, 앱 안 브라우저): 한 화면 5문항·문항마다 선택지 4개 안에 있음, 순서 섞임과 새로 고침 뒤 같은 순서, 이탈 동시 이벤트 1번·1.5초 뒤 2번, 내 답안(공개 전 정답 글 0), 순위표 숫자만(1/응시자1/4/33), 11-4 응시자 화면에 출제자 표지 없음 | `img/E26-1-attempt-screen.jpg`, `img/E26-2-my-answers-before-reveal.jpg`, `img/E26-3-leaderboard.jpg`, `img/E26-4-contest-player-submitted.jpg`, `img/E26-5-start-before-blocked.jpg`(3~5는 사용자가 물어 03:47 KST에 더 찍음) | 07b574f(화면 코드)·8f92e4a(기록) | 기능 시험 증거 |
| E27 | 12-11 03:03 | 지각 제출 시험(응시자2): 5분 32초 뒤 다시 들어가도 문항·선택지·제출 단추 남음, 「지각: …」 result, 0점·순위표에 없음. 시험 스크립트가 5번 문항 답을 잘못 고른 실수(영향 없음)도 적음 | `raw/E27-late-submit.md`, `img/E27-1-late-reentry.jpg`, `img/E27-2-late-result.jpg` | bd0515a 코드로 확인 | 기능 시험 증거, E25 고친 뒤 확인(다) |
| E28 | 12-11 03:08 | 출제자 응시 목록 `leave-count` 2·0·1이 DB·응시 화면과 같음, 외부인(curl)으로 첫 화면→대회→순위표 200·숫자만. 탭 전환은 이벤트를 JS로 보낸 시험이라는 한계 적음 | `raw/E28-setter-leave-and-anon.md`, `img/E28-1-setter-leave-count.jpg` | 6e062d1 | 기능 시험 증거 |
| E29 | 12-11 03:50 | **과제 13 리뷰(보안 5 S1·QA 1 Q1~Q7) 고침**: 고치기 전 출력(git log -1·코드 위치), RED(단위 11·DB 08 함수 없음), 마이그레이션 008, GREEN(61/61, DB 08 5/5·05 37/37), 화면 확인(틀린 id 막힘, 시간 DB와 1초 안, 두 탭 잠금, 제출 result 보임) | `raw/E29-review-fixes-player.md`, `img/E29-1~3` | 고치기 전 35da905(QUIZ_13_03), 고친 cc118ba | 서브에이전트 활용, 고치기 전후(나·다) |
| E30 | 12-11 04:00 | 정답 공개 시각(종료+5분, 04:00) 뒤 내 답안: 정답 칸 5개, 내 답과 함께 보임(공개 전은 E26-2) | `raw/E30-answer-reveal.md`, `img/E30-1-my-answers-revealed.jpg` | cc118ba 코드로 확인 | 기능 시험 증거 |
| E31 | 12-11 04:24~04:45 | **배포 앱 시험(Playwright MCP, 공고 3.3절 4번)**: 외부인 화면·build-sha 7a46293, 깃허브 로그인 뒤 배포 주소로 돌아옴, 시작 전 막힘, 마감 뒤 지각 0점, 출제자 응시 목록 이탈 5 = DB. Playwright 창은 탭 전환 이벤트가 오지 않아 이탈을 못 잼 → 사용자 보통 크롬에서 화면 4 = DB 4 | `raw/E31-deploy-playwright.md`, `img/E31-1~10`(4·5·10은 결과가 펼쳐진 대화 화면) | 배포 판 7a46293, 기록 b075f4b | MCP 대화 화면(Playwright), 기능 시험 |
| E32 | 12-11 04:47, 12-12 00:4x | **Supabase MCP 접근 설정 확인·바꾸기(공고 3.3절 4번)**: RLS·정책·권한 조회, 외부인 qz_contests 읽기를 4개 열로 줄임(마이그레이션 009, 시험 09 3/6→6/6), 배포 외부인 화면 그대로. DB 시험 01은 시험 데이터 때문에 2개 실패(009와 무관) | `raw/E32-supabase-mcp-access.md`, `img/E32-1~3`(대화 화면) | 확인 b075f4b, 바꾸기 45d57b4 | MCP 대화 화면(Supabase 확인·바꾸기) |
| E33 | 12-12 00:3x | **시험 데이터 정리 시기를 마감 뒤(12/15 09:00 전)로 잘못 정함(클로드 오류, 사용자가 찾음)**: 공고 PDF 1.1절 마감 뒤 변경 금지와 대조 | `raw/E33-cleanup-deadline-wrong.md`, `img/E33-1~4` | 틀림 c86aed3(7a46293), 고치기 전 증거 b075f4b, 고침 f9ac951 | 클로드 오류 가·나·다 |
| E34 | 12-12 01:1x | **화면 디자인(아이들도 보기 쉬운 대회 느낌)**: 바꾸기 전 배포 화면과 바꾼 뒤 로컬 화면, 표지 42가지 그대로, tsc·lint 0, vitest 67/67, 빌드 성공. 응시 화면은 견본으로 확인 | `raw/E34-design.md`, `img/E34-1~10` | 커밋 전 | 디자인 변경 전후 |
| E35 | 12-12 01:4x | **과제 14-4 배포 앱 표지 점검(공고 2.6.11항)**: 출제자 6·외부인 7·응시자 10 화면, ② 줄은 question-unapprove(2.6.5항 「다른 표지」) 말고 모두 없음. 시험 계정 이름 「테스트출제자」로 바꿈 | `raw/E35-testid-check.md`, `img/E35-1~2`, `scripts/testid-check.js` | fddc027 배포 | 14-4 표지 점검 |
| E36 | 12-12 01:5x | **외부인 응시 목록이 「막힘」 대신 「실패」(클로드 오류, 14-4에서 발견)**: 권한 오류를 「실패」로 바꿔 보임. 공고 2.4절·2.6.6항과 대조, 로그인 화면 보내기 대신 result 「막힘」으로 고침 | `raw/E36-anon-attempts-fail.md`, `img/E36-1~2` | 틀림 b41e9d6, 고치기 전 증거 커밋 뒤 고침 | 클로드 오류 가·나·다 |

## 보고서에 쓰지 않기로 한 캡처(`img/_excluded/`)

| 파일 | 까닭 |
|---|---|
| batch1-1 | ChatGPT 메뉴. 과제와 무관 |
| batch1-2, 3, 4 | 예전 Supabase 프로젝트 목록·일시 정지 화면. 이 과제 프로젝트가 아님 |
| batch1-5 | 새 프로젝트 화면 위쪽(이름·비밀번호 칸). 아래쪽 설정 화면(E05-1)으로 충분 |
| batch1-8 | E06-1과 같은 답(아래 깃허브 안내만 더 보임) |
| batch1-9 | 빈 이미지 |
| batch1-11 | E06-2를 자른 것. 날짜가 보이는 E06-2를 씀 |
| batch1-16 | 깃허브 Client secrets 칸. 내용 없음 |
| batch1-20-chatgpt-HOLD | ChatGPT와 역할을 나눈 대화. **보류**: 보고서의 AI 활용 방식에 쓸 수 있으나 왼쪽 목록에 개인 대화 제목이 보여 자르고 써야 함 |
| batch2-6, batch2-15 | 6은 E09-1을 펼친 같은 장면, 15는 DB 시험 실행 중 화면(결과 없음) |
