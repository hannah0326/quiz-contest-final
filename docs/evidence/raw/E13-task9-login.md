<!-- 작성: 2026-12-10 15:55 KST -->
# E13 과제 9: Supabase 연결, 로그인, 역할 선택 화면 확인

- 확인 환경: 로컬 `npm run dev`(http://localhost:3000), 클로드 앱의 내장 브라우저

## 9-1 표지 점검(공고 2.6.11항 점검 코드와 같은 방식)

| 화면 | 있는 공고 표지 | 공고에 없는 이름 |
|---|---|---|
| `/`(로그인 전) | login-email, login-password, login-submit, login-github, build-sha, submitter | 없음 |
| `/login` | login-email, login-password, login-submit, login-github, build-sha, submitter | 없음 |

- 로그인 전에 `/onboarding`을 열면 `/login`으로 감
- 틀린 이메일·비밀번호(없는 시험 주소)로 로그인하면 `result`에 「실패: 이메일 또는 비밀번호가 맞지 않음」

## 9-3 깃허브 로그인 단추

- `login-github`을 누르면 github.com 로그인 화면으로 감(「to continue to quiz-contest」). 캡처 `img/E13-1-github-auth-screen.jpg`
- 깃허브 계정으로 실제 로그인하는 것은 사용자가 함

## 9-4 비밀 키 노출 검사(`npm run build` 뒤 `.next/static`)

| 찾은 글 | 들어 있는 파일 수 |
|---|---|
| `OPENROUTER` | 0 |
| `sb_secret` | 0 |
| `service_role` | 0 |

- 키 값 자체로 찾는 검사는 `.env`를 읽는 일이라 하지 않음(이름으로만 검사, 프로젝트 규칙)

## 도중에 고친 것

- 첫 화면에서 Next.js 오류 「runtime data during prerendering」: 설정의 `cacheComponents: true` 때문에 쿠키를 읽는 부분은 `<Suspense>` 안에 있어야 함. 공식 안내(`node_modules/next/dist/docs/messages/blocking-prerender-dynamic.md`)대로 세 화면을 나눠 고친 뒤 오류 없음
- `proxy.ts` 타입 오류: `ResponseCookies`에 `setAll`이 없어 쿠키를 하나씩 옮기게 고침
