<!-- 작성: 2026-12-11 00:45 KST -->
# E19 클로드가 「고쳤다」고 한 로그인 주소 수정에서 새 문제(서브에이전트 security-reviewer가 발견)

## 가. 클로드가 틀렸다는 증거

- 커밋 `36bf6a2` `fix: 보안 리뷰 2 지적 1·2번 고침(재검토에서 새 문제 발견, 고치기 전)`, 태그 `QUIZ_11_05`(문서 커밋 `a1ef675`)
- 틀린 곳: `lib/site-url.ts` 7~11행(`siteUrl`), `lib/login-error.ts` 4·9행
- 클로드 보고(2026-12-11 00:4x, 이 세션): 1번은 「요청 헤더를 더 이상 쓰지 않습니다」라며 고쳤다고 보고함. 미리보기 배포·다른 주소 접속에서 로그인이 깨지는 점, 값 검사가 없는 점은 말하지 않음
- 이를 찾은 것: security-reviewer 재검토(`docs/review/security-review-03-fix-check.md`)

## 나. 직접 확인한 증거(고치기 전 판에서 명령과 출력 원문)

실행: 2026-12-11 00:45 무렵, 사용자 터미널 패널 탭 「review3 before-fix」(클로드가 run_in_terminal로 실행). 같은 명령 줄에서 `git log -1`이 먼저 찍혀 고치기 전 판임을 보임. 스크립트: `raw/E19-evidence-site-url.mjs`(고치기 전 `lib/site-url.ts`를 그대로 불러 실행)

```
PS C:\Users\shinh\Study_07> git log -1 --oneline; git status --short; node --no-warnings <세션 임시 폴더>\evidence-site-url.mjs
a1ef675 (HEAD -> feat/quiz-app, tag: QUIZ_11_05) docs: 보안 리뷰 2 결정, 리뷰 3 결과, 계획 체크 표시 맞춤
--- A: 미리보기 배포에서 로그인하면 운영 주소로 돌아감
A preview (VERCEL_URL=quiz-git-feat.vercel.app) => "https://quiz-contest.vercel.app"
--- B: SITE_URL 검사 없음, 운영에서 값이 없으면 localhost
B1 SITE_URL 스킴 없음                            => "quiz-contest.vercel.app"
B2 SITE_URL 앞뒤 공백                            => " https://quiz-contest.vercel.app "
B3 운영(NODE_ENV=production) 값 없음              => "http://localhost:3000"
--- C: 코드 타입과 문구 표가 따로 선언됨(lib/login-error.ts)
4: const MESSAGES = new Map<string, string>([
9: export type LoginErrorCode = 'github-start' | 'github-callback';
```

(`git status --short` 출력이 비어 있음 = 바뀐 파일 없음. 주소 값은 재현용 예시이며 실제 배포 주소가 아님)

읽는 법:
- A: 미리보기 주소에서 로그인을 시작해도 돌아갈 곳이 운영 주소라, 로그인 확인 쿠키가 없는 곳으로 가서 로그인이 깨짐
- B1·B2: 잘못 넣은 값이 그대로 돌아갈 주소가 됨. B3: 운영에서 설정이 없으면 로그인 뒤 localhost로 감

## 캡처

- `img/20261211-0044_E19-1-review3-before-fix-terminal.png`: 클로드 창. 터미널 패널이 닫혀 있어 터미널 출력은 찍히지 않음(위 원문이 주 증거)
- 이 캡처에 클로드의 중간 안내 「I reproduced A, B and C in the terminal on the pre-fix version (a1ef675). Next I'll capture the Claude window as evidence.」가 **영어로** 찍힘. 이 차례의 다른 중간 안내(「Writing the tests first …」, 「Fix 2 works on screen …」, 「The security reviewer is checking …」, 「Fixes 1 and 2, the PLAN checkboxes …」)도 영어였음. E15·E17에 이어 세 번째 재발

## 고치기(TDD, superpowers:test-driven-development)

사용자 조건: 「불필요하게 구현범위 넓히지말고 실제 배포해서도 정상적으로 로그인 할 수 있게」. 그래서
- A: 미리보기 배포 로그인은 새로 지원하지 않고(범위를 넓히지 않음) 「지원하지 않음」을 코드 주석과 PLAN 14-1에 적음. 운영은 Vercel `SITE_URL`에 실제 접속 주소를 넣으면 그 값이 Vercel 값보다 먼저 쓰임(우선순위 시험 추가)
- B: `SITE_URL`을 `new URL()`로 읽어 http/https만 받고 origin만 씀(공백·경로 제거). 운영(NODE_ENV=production)에서 값이 하나도 없으면 localhost로 보내지 않고 오류
- C: 문구 표 하나에서 코드 타입을 만들고 `Object.hasOwn`으로 조회

RED(고치기 전 코드, 새 시험 추가 뒤 `npx vitest run tests/unit/login-safety.test.ts`):
```
     × SITE_URL의 앞뒤 공백과 경로는 떼고 주소(origin)만 씀 4ms
     × SITE_URL에 https:// 가 없으면 오류 2ms
     × 운영(NODE_ENV=production)에서 SITE_URL도 Vercel 값도 없으면 오류 0ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
      Tests  3 failed | 7 passed (10)
```
(우선순위, `__proto__`·`constructor` 시험은 고치기 전에도 통과: 앞으로 바뀔 때 지키는 시험)

GREEN: 같은 파일 10/10, 전체 `npm test` 24/24, tsc 0, eslint 0, build 통과

## 다. 고친 증거

- 고친 커밋: `13a97f0` `fix: 로그인 돌아올 주소 값 검사와 배포 주소 우선(보안 리뷰 3 A·B·C)`(태그 `QUIZ_11_06`은 다음 기록 커밋에 붙음)
- 같은 터미널 탭에서 같은 스크립트를 고친 뒤 작업 폴더로 다시 실행(커밋 전이라 `git status`에 바뀐 파일이 보임):
```
B1 SITE_URL 스킴 없음                            => "ERROR SITE_URL은 https:// 로 시작하는 주소여야 함"
B2 SITE_URL 앞뒤 공백                            => "https://quiz-contest.vercel.app"
B3 운영(NODE_ENV=production) 값 없음              => "ERROR SITE_URL이 없음: 배포 환경 변수에 SITE_URL을 넣어야 함"
5: const MESSAGES = {
10: export type LoginErrorCode = keyof typeof MESSAGES;
```
- A 줄은 고친 뒤에도 같음(`https://quiz-contest.vercel.app`): 미리보기 로그인은 지원하지 않기로 했기 때문. 운영 주소가 다를 때는 SITE_URL이 먼저 쓰임(시험 「SITE_URL과 Vercel 운영 주소가 둘 다 있으면 SITE_URL을 씀」)
- 로컬 화면: 깃허브 로그인 이동 주소의 `redirect_to=http://localhost:3000/auth/callback`, `/login?error=__proto__`·`constructor`는 안내 없음, `github-callback`은 정해 둔 문구(클로드가 앱 안 브라우저로 확인)
- **배포에서의 확인은 과제 14-2**(배포 주소에서 깃허브 로그인 → 배포 주소로 돌아옴)
