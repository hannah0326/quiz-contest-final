<!-- 작성: 2026-12-10 17:12 KST -->
# 보안 리뷰 2: 과제 9~11 서버·화면 코드

- 검토자: security-reviewer 서브에이전트(읽기 전용, 도구 Read·Grep·Glob). 만든 대화와 맥락을 분리해 검토함
- 맡긴 날: 2026-12-10 17:13 KST, 결과 받은 날: 2026-12-10 17:12 KST
- 대상: proxy.ts, lib/supabase/*, app/actions/*, app/auth/callback, app/login, app/onboarding, app/page.tsx, app/contests/*
- 아래는 리뷰어 보고를 본 대화가 옮겨 적은 것임. 사용자 결정 전이라 고친 것은 없음

## 요약

치명·높음 없음. 보통 1, 낮음 4. 정답·자료 노출, 비밀 키 번들 유입, 서버 액션의 소유자 확인 누락 경로는 찾지 못함(권한 판단은 DB 함수가 함)

## 지적

| 번호 | 심각도 | 위치 | 문제 | 리뷰어 제안 |
|---|---|---|---|---|
| 1 | 보통 | `app/actions/auth.ts:26-33` siteOrigin | 깃허브 로그인 돌아올 주소를 origin·x-forwarded-host 헤더로 만듦. 앞단이 헤더를 그대로 넘기는 배포에서는 조작 호스트가 redirectTo로 들어감. 마지막 방어선은 Supabase Redirect URLs 허용 목록 | 배포 주소를 서버 환경 변수로 고정하거나 허용 호스트와 비교 |
| 2 | 낮음 | `app/login/page.tsx:13-14` | `/login?result=실패...`면 아무 글이나 화면에 보임(XSS는 아님, 글 위조 링크 가능) | 글 대신 코드값을 받아 정해 둔 문구로 바꿈 |
| 3 | 낮음 | `proxy.ts:32`, `lib/supabase/server.ts:41` | getClaims는 비대칭 키일 때 서명만 확인해 로그아웃 뒤에도 만료까지 토큰이 유효할 수 있음. 실제 권한은 DB auth.uid()라 피해 작음 | (확인만) |
| 4 | 낮음 | `app/actions/questions.ts`, `contests.ts` | 서버 액션 인자를 런타임에 확인하지 않음. DB가 막고 오류 문구도 일반화됨 | 필수 아님 |
| 5 | 낮음(참고) | `app/actions/questions.ts:33` | origin(manual/ai)을 화면이 정함. 본인 데이터라 보안 경계 아님 | AI 초안(과제 12)은 서버가 origin='ai'를 정하게 함 |

## 문제 없다고 확인한 것

- 다른 사람 대회·문항 id: DB 함수가 auth.uid()와 소유자·시작 전 여부로 막음. qz_* 함수 모두 anon 실행 회수
- 정답·자료: qz_contest_view가 소유자에게만 줌. SetterPanel props는 is_owner일 때만 넘어가 비소유자 HTML·RSC에 없음
- 비밀 키: server.ts에 server-only, 브라우저 코드는 NEXT_PUBLIC_ 공개 값만. .env는 열지 않음
- /auth/callback: next·redirect 파라미터를 받지 않아 오픈 리다이렉트 없음
- 시간 규칙은 DB now()로 판단, 화면 Date.now()는 표시용

## 리뷰어가 확인하지 못한 것

- Supabase Redirect URLs 허용 목록, JWT 서명 키 종류(대시보드 설정)
- 배포(Vercel)가 x-forwarded-host를 어떻게 다루는지
- 응시자 화면·AI 초안 코드(아직 없음). AI 코드에는 server-only가 있어야 함

## 사용자 결정

(결정 전)
