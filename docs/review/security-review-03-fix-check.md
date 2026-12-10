<!-- 작성: 2026-12-11 00:35 KST -->
# 보안 리뷰 3: 보안 리뷰 2 지적 1·2번 고침 재검토

- 검토자: security-reviewer 서브에이전트(읽기 전용). 고친 대화와 맥락을 분리해 재검토
- 대상(커밋 전 작업 폴더): `lib/site-url.ts`, `lib/login-error.ts`, `app/actions/auth.ts`, `app/auth/callback/route.ts`, `app/login/page.tsx`, `tests/unit/login-safety.test.ts`
- 아래는 리뷰어 보고를 본 대화가 옮겨 적은 것임

## 결론

1번(돌아올 주소)·2번(주소 글 표시)은 코드 기준으로 막힘. 다만 **고치면서 새 문제가 생김**(아래 A·B)

## 새로 생긴 문제

| 기호 | 심각도 | 위치 | 문제 | 리뷰어 제안 |
|---|---|---|---|---|
| A | 보통 | `lib/site-url.ts:9`, `app/auth/callback/route.ts`, `app/actions/auth.ts` | 돌아올 주소를 Vercel 운영 주소(보통 *.vercel.app)로 고정해서, 미리보기 배포나 다른 주소(맞춤 도메인)로 접속하면 로그인 확인 쿠키·세션 쿠키가 있는 호스트와 돌아가는 호스트가 달라 로그인이 깨짐. 이전 코드(요청 호스트로 돌아감)에는 없던 동작 | 운영은 Vercel에 SITE_URL을 실제 접속 주소로 명시. 미리보기는 VERCEL_ENV가 production이 아닐 때 VERCEL_BRANCH_URL·VERCEL_URL 사용 또는 미리보기 로그인 미지원을 문서에 적음 |
| B | 낮음 | `lib/site-url.ts:8,10` | SITE_URL을 검증하지 않음(스킴 없음·공백·경로). 둘 다 없으면 운영에서도 조용히 localhost로 감 | `new URL()`로 읽고 origin만, http/https 확인, trim. 운영에서 값이 없으면 오류 |
| C | 낮음 | `lib/login-error.ts:4,9` | 코드 타입과 문구 표가 따로 있어 한쪽만 고칠 수 있음(보안 아님) | 표에서 타입을 만듦 |

## 시험이 덮지 못하는 것

- 1번: auth.ts·callback이 실제로 siteUrl()을 쓰는지, Host·x-forwarded-host를 바꿔도 이동 주소가 그대로인지 시험 없음. SITE_URL이 Vercel 값보다 먼저라는 우선순위 시험 없음. 빈 문자열·스킴 없는 값 시험 없음
- 2번: `__proto__`, `constructor` 시험 없음(지금은 Map이라 안전)

## 확인하지 못한 것

Vercel 환경 변수(SITE_URL, 시스템 변수 노출), next.config의 서버 액션 allowedOrigins, 시험 실행(리뷰어는 명령을 실행하지 않음)

## 사용자 결정(2026-12-11 01:0x KST)

A·B·C 모두 받아들임. 사용자 조건(원문): 「불필요하게 구현범위 넓히지말고 실제 배포해서도 정상적으로 로그인 할 수 있게 하는게 가장 중요한거야.」
수정 전 증거는 클로드가 직접 확보함(사용자 지시)

처리(2026-12-11, E19): A는 SITE_URL 우선 시험과 배포 설정(PLAN 14-1), 미리보기 로그인은 지원하지 않음으로 정리. B는 값 검사와 운영에서 값 없을 때 오류. C는 문구 표에서 타입을 만듦. 시험 빈틈 중 우선순위·이상한 값·`__proto__`·`constructor`는 시험을 더함. 로그인 시작·콜백 코드에 가짜 요청을 넣는 시험은 범위를 넓히지 않기 위해 더하지 않고, 앱 안 브라우저 확인과 과제 14-2 배포 확인으로 대신함
- 고친 커밋: `13a97f0`, 기록 `6709b7e`(태그 `QUIZ_11_06`). 배포에서의 로그인 확인은 과제 14-2
