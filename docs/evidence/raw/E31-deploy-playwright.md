<!-- 작성: 2026-12-11 04:24 KST -->
# E31 배포 앱 시험(Playwright MCP, 과제 14)

- 배포 주소: https://quiz-contest-final-swart.vercel.app (Vercel, main 기본 브랜치 Production)
- 배포 판: main `7a46293`(화면 아래쪽 `build-sha`로 확인)
- 설정(사용자가 대시보드에서 함): Vercel `SITE_URL`(배포 주소) 넣고 Redeploy, Supabase Site URL을 배포 주소로, Redirect URLs에 `https://quiz-contest-final-swart.vercel.app/auth/callback`·`http://localhost:3000/auth/callback`(캡처 `img/E31-1-supabase-url-config.png`, localhost 줄 넣기 전)
- 도구: Playwright MCP(`mcp__plugin_playwright_playwright__*`). 지금까지 쓴 앱 안 브라우저와 다른 도구

## 1. 외부인(로그아웃) — 04:24 KST
첫 화면(browser_evaluate 원문):
```
{"submitter":"1951 신한나","contestLinks":[{"t":"시험용 대회1",...},{"t":"시험용 대회3(정답 공개 확인용)",...},{"t":"시험용 대회2",...}],"login":true}
footer: "7a46293 1951 신한나"  (<span data-testid="build-sha">7a46293</span> <span data-testid="submitter">1951 신한나</span>)
```
대회2 화면: `"setterMarks":[]`, 「응시하려면 로그인하세요」, `leaderboardLink` 있음
순위표(`leaderboard-link` 클릭):
```
{"rows":[{"rank":"1","name":"응시자3","score":"5","elapsed":"9"},{"rank":"2","name":"응시자1","score":"4","elapsed":"33"}],"hasAt":false}
```
- 캡처: `img/E31-2-deployed-leaderboard-anon.png`(Playwright 스크린샷), `img/E31-3-claude-playwright-mcp-anon.png`(클로드 대화 화면, 도구 결과는 접혀 있음)

## 2. 깃허브 로그인(14-2, S01·S02) — 04:27 KST
사용자가 Playwright 창에서 「깃허브로 로그인」을 눌러 직접 인증. 돌아온 뒤(browser_evaluate 원문):
```
{"url":"https://quiz-contest-final-swart.vercel.app/onboarding","text":"역할 선택\n역할(한 번 고르면 바꿀 수 없음)\n 출제자: 대회를 열고 문항을 냄\n 응시자: 대회에 응시함\n\n이름(순위표에 보임) \n\n저장\n로그아웃","footer":"7a46293 1951 신한나","logout":true,"login":false}
```
- 인증 뒤 배포 주소로 돌아옴(localhost로 가지 않음). 역할 선택 화면으로 감
- Supabase MCP(읽기, 이메일 열 안 봄): 방금 로그인한 계정은 `provider github`, 만든 때 2026-12-10 16:38(과제 9 로컬 로그인 시험 때), `last_sign_in 2026-12-11 04:27:00`, `role null` → 역할을 고른 적 없는 계정이라 역할 선택 화면이 맞음
- 사용자 결정: 이 깃허브 계정은 역할을 고르지 않고 둠. 다음 시험은 채점용 계정으로 이메일 로그인해서 함

## 3. 배포 시험용 대회4
Supabase MCP `execute_sql`로 만듦(대회3의 출제자·자료·승인 문항 5개 복사): id `18afa169-e212-4463-9deb-2aa803b9fea2`, 2026-12-11 04:36~06:36 KST. 12/15 정리 대상

## 4. 응시자1(사용자가 Playwright 창에서 이메일 로그인) — 04:30 KST
- 시작 전 대회4에서 `start-attempt` 클릭 → `{"result":["막힘: 대회가 아직 시작하지 않음"]}`(공고 2.4절)
- 공고 3.3절 4번 「Playwright MCP로 배포 앱의 기능을 시험한 대화 화면」: 사용자가 깃허브 로그인 결과(2절) 도구 호출을 펼쳐 찍어 붙임 → `img/E31-4-claude-playwright-result-github-login.png`, 같은 장면을 클로드 창으로도 찍음 → `img/E31-5-claude-playwright-expanded.png`(04:32)

## 5. 실제 탭 전환 이탈(공고 2.5절) — Playwright 창에서는 잴 수 없음
- 04:36:12 응시 시작(DB `started_at`), 화면 `남은 시간: 4:57`, 문항 5개
- (가) Playwright MCP `browser_tabs new` → 3초 → `select 0`: 안내 「응시 화면을 0번 벗어났습니다」
- (나) 페이지에 직접 감시를 붙임(`visibilitychange`·`blur`·`focus`·`pagehide`·`pageshow`를 `window.__ev`에 쌓음) 뒤 `select 1` → 2초 → `select 0`: `{"events":[],"vis":"visible"}`
- (다) 사용자가 Playwright 크롬 창에서 마우스로 다른 탭·다른 프로그램 창을 눌렀다 돌아옴(04:38): `{"events":[],"vis":"visible","hasFocus":true}`, DB `leave_count 0`
- 판단: 앱의 감시뿐 아니라 직접 붙인 감시에도 이벤트가 하나도 오지 않음 → Playwright가 띄운 크롬은 페이지를 늘 「보임·포커스」로 유지함(자동화 환경의 성질). 이 창으로는 이탈 기능을 시험할 수 없음. 앱 오류라는 증거는 아님(앱 코드는 76~77행에서 `visibilitychange`·`blur`를 들음)
- DB `qz_record_leave`는 제출 전이면 마감 뒤에도 기록함(함수 원문 확인) → 사용자의 보통 크롬에서 같은 응시로 다시 시험

## 6. 보통 크롬에서 실제 탭 전환(사용자가 직접) — 04:40~04:41 KST
- 사용자가 평소 크롬에서 응시자1로 로그인 → 대회 화면 「응시 중임: 이어 풀기」(캡처 `img/E31-6-user-chrome-contest-resume.png`) → 같은 응시가 열림
- 다른 탭에 두 번 다녀옴 → 화면 「응시 화면을 2번 벗어났습니다」(사용자 캡처 `img/E31-8-user-chrome-leave-2.png`, 남은 시간 0:13)
- 04:41:10 DB `leave_count 4` → 캡처·붙여 넣기로 크롬 창 포커스를 잃은 것도 셈(`blur`) → 사용자가 새로 고침 뒤 화면 「4번」, DB 4와 같음
- 결론: 실제 사람의 탭 전환은 화면과 DB 모두에 기록됨. Playwright 창(5절)에서만 잴 수 없음

## 7. 마감 뒤 제출(S11, Playwright) — 04:42 KST
- 마감(04:41:12) 뒤 응시 화면: `["남은 시간: 0:00 (제한 시간이 지남. 지금 내면 지각 제출로 기록됨)","","응시 화면을 5번 벗어났습니다. …"]`, 선택 칸 20개 모두 쓸 수 있음
- `submit-answers` 클릭 → `{"results":["지각: 제한 시간(5분)이 지나 지각 제출로 기록됨(0점, 순위표에 나오지 않음)"],"submitDisabled":true}`(캡처 `img/E31-7-deployed-late-submit.png`)
- DB: `{"leave_count":5,"is_late":true,"score":0,"submitted_kst":"2026-12-11 04:42:12"}`(5번째는 사용자의 크롬 창 오감)

## 8. 출제자 응시 목록(S15) — 04:45 KST
- 처음 로그인은 사용자 보통 크롬에서 됨(DB `last_sign_in 04:43:46 한나(출제자)`), Playwright 창은 응시자1 그대로여서 출제자 표지 없음(`testids: leaderboard-link·build-sha·submitter`, 「지각 제출함: 내 답안 보기」) → 사용자가 Playwright 창에서 다시 로그인
- 대회4 화면(출제자): 문항 5개와 정답, 「대회가 시작되어 자료와 문항을 바꿀 수 없음(승인 문항 5개)」
- 「응시 목록」 → `/contests/18afa169-…/attempts`:
```
응시자	시작	제출	상태	화면 이탈 횟수
응시자1	2026-12-11 04:36	2026-12-11 04:42	지각	5
leaveCounts: ["5"]
```
- DB `leave_count 5`와 같음(캡처 `img/E31-9-deployed-setter-leave-count.png`)

- 대화 화면 캡처(사용자가 펼쳐 찍음): `img/E31-10-claude-playwright-setter-leave5.png`(browser_evaluate 출력 응시자1 … 지각 5, leaveCounts ["5"])
