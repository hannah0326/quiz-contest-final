<!-- 작성: 2026-12-10 16:16 KST -->
# E14 사용자가 찾은 오류: 로그인 뒤 역할 선택 화면의 Next.js 「Date.now()」 문제

## 어떻게 찾았나

- 사용자가 Supabase 대시보드에서 시험용 이메일 계정을 만들어 로컬 화면(http://localhost:3000)에서 직접 로그인함
- 로그인은 됐고 `/onboarding`(역할 선택)으로 제대로 감. 그런데 화면 왼쪽 아래에 Next.js 개발 도구의 「1 Issue」가 뜸
- 캡처: `img/E14-1-nextjs-date-now-issue.png`(오류 내용), `img/E14-2-onboarding-after-login.png`(화면)
- 클로드는 과제 9를 확인할 때 **로그인하지 않은 상태**만 봤음(표지 점검, 로그인 실패 안내, 깃허브 이동). 로그인한 상태로 화면을 그리는 경우는 확인하지 못해 놓침

## 개발 서버 기록 원문

```
Error: Route "/onboarding": Next.js encountered the unstable value `Date.now()` while prerendering.

This value can change between renders, so it must be either prerendered or computed later.

Ways to fix this:
  - [dynamic] Render at request time by calling `await io()` before this read inside a parent `<Suspense>` boundary
  - [cache] Prerender and cache the value with `"use cache"`
  - [client] Move the read into a Client Component and wrap it in a parent `<Suspense>` boundary
  - [measure] If the value is for telemetry, use a timing API such as `performance.now()`

Learn more: https://nextjs.org/docs/messages/blocking-prerender-current-time
    at OnboardingPage (app\onboarding\page.tsx:34:9)
> 34 |         <RoleArea />
```

## 까닭(클로드가 공식 문서로 확인함)

- 이 프로젝트의 `next.config.ts`는 `cacheComponents: true`, `partialPrefetching: true`를 켬
- Next.js 공식 문서(`node_modules/next/dist/docs/app/api-reference/functions/io.md`의 「Synchronous IO after request data」): Partial Prefetching을 켜면 `cookies()`가 미리 그리기(runtime prerendering) 중에도 값을 돌려줄 수 있음. 그 뒤에 시각(`Date.now()`)을 바로 읽으면 이 오류가 남
- 우리 코드: `RoleArea` → `getMe()` → `createClient()`가 `cookies()`를 읽고 → `supabase.auth.getClaims()`가 로그인 세션이 있으면 만료 시각을 확인하려고 안에서 `Date.now()`를 부름(`@supabase/auth-js`의 `GoTrueClient.js`)
- 로그인하지 않았으면 세션이 없어 만료 확인을 하지 않으므로 오류가 나지 않음. 그래서 로그인 전 확인으로는 보이지 않았음
- 같은 `getMe()`를 쓰는 첫 화면 `/`도 로그인한 상태에서는 같은 문제가 날 수 있음

## 영향

- 화면이 깨지거나 로그인·역할 저장이 막히지는 않음(사용자 캡처 2에서 화면은 정상). Next.js가 「이 화면은 미리 그릴 수 없어 요청 때마다 기다려야 함」을 개발 중에 알려 주는 오류임
- 다만 개발 도구에 오류가 남은 채로 두면 다른 오류를 놓치기 쉽고, 배포 빌드에서 막힐 수 있어 고침

## 고칠 방법(공식 문서의 첫 번째 방법)

- `lib/supabase/server.ts`의 `createClient()` 맨 앞에서 `await io()`(`next/cache`)를 부름. 「이 뒤로는 요청마다 새로 계산함」을 Next.js에 알려, 미리 그리기 중에는 멈추고 요청 때 그림

## 고친 뒤 확인

- 고치기 전 커밋: bf95b9d(코드), 2dd4990(증거) `QUIZ_09_01`
- `lib/supabase/server.ts`의 `createClient()` 맨 앞에 `await io()`를 넣음
- 타입 검사, 린트, 빌드 통과
- 사용자가 로그인한 창에서 `/onboarding`을 새로 고침 → 「1 Issue」가 사라지고 왼쪽 아래에 `N` 표시만 남음. 캡처 `img/E14-3-onboarding-fixed-no-issue.png`
