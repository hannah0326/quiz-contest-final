<!-- 작성: 2026-12-13 00:07 KST (보안 헤더를 넣기 전 상태. 고친 결과는 아래에 덧붙임) -->

# E43 다른 사이트가 앱을 끼워 넣을 수 있던 문제(보안 헤더)

- 찾은 때: 최종 검토(E42 4번). 사용자가 2026-12-13 00:0x에 「헤더 3줄을 넣고 푸시한 뒤 전체 시험」을 지시함
- 고치기 전 커밋: f93677f, 배포판: 5a5180c

## 고치기 전(00:07, 배포 앱 `curl -sI /login`)
보안 관련 헤더는 `Strict-Transport-Security`(Vercel 기본값) 하나뿐임. `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`는 없음

```
HTTP/1.1 200 OK
Access-Control-Allow-Origin: *
Cache-Control: public, max-age=0, must-revalidate
Content-Type: text/html; charset=utf-8
Server: Vercel
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Matched-Path: /login
```

## 고치기 전 재현(Playwright, 외부인)
다른 사이트를 흉내 낸 화면에 `<iframe src="…/login">`을 넣음 → `{"보이는_로그인_단추":1,"build":"5a5180c"}`. 로그인 화면이 그대로 끼워짐(`img/E43-before-iframe.png`)

## E42 안내 정정(사용자 질문)
중간 안내에서 「25개 중 17개 실패, 7개 통과」로 들리게 말함. 실제는 17개 실패, **8개 통과**임. 통과한 것은 정상 문항 1~7번과 19번 「대회 이름 100자는 됨」

## 고침(2026-12-13 00:12 KST 기록)
- `next.config.ts`의 `headers()`에 3개를 붙임: `Content-Security-Policy: frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`. 스크립트 CSP는 Next.js 인라인 스크립트를 막을 수 있어 뺌
- 시험 먼저: `tests/unit/security-headers.test.ts` 고치기 전 `1 failed | 79 passed (80)`(`expected [] to deeply equal …`) → 고친 뒤 80/80, tsc 0, eslint 0, build 성공. 커밋 d3d9501

## DB 전체 회귀 시험(마이그레이션 010 적용 뒤)
| 파일 | 결과 | 실행 |
|---|---|---|
| 01 | 39/39 | 12/13 00:0x |
| 02·03·04 | 8/8 · 18/18 · 29/29 | 12/12 23:55 |
| 05 | 37/37 | 12/13 00:0x |
| 06 | 27/27 | 12/13 00:0x |
| 07 | 13/13 | 12/13 00:0x |
| 08·09 | 5/5 · 6/6 | 12/13 00:0x |
| 10 | 25/25 | 12/12 23:5x |
| 합계 | **207/207** | 실행 사이에 DB 정의는 바뀌지 않음 |

## 지금 DB와 db/schema.sql 전체 대조
DB의 시스템 카탈로그를 읽은 결과를 대화 기록에서 그대로 꺼내 파일과 항목별로 견줌. 적용된 마이그레이션 12개 = `supabase/migrations/` 파일 12개
(처음 대조에서 함수 32개가 모두 「다름」으로 나옴 → 대조 스크립트가 함수 본문을 여는 `$function$`에서 일찍 자른 오류. 끝 표시까지 읽게 고쳐 다시 대조함. schema.sql은 바꾸지 않음)

```
열(순서·형식·기본값): DB 37 / 파일 37 / 같음
제약: DB 25 / 파일 25 / 같음
인덱스: DB 4 / 파일 4 / 같음
RLS: DB 6 / 파일 6 / 같음
함수(본문 해시): DB 32 / 파일 32 / 같음
트리거: DB 7 / 파일 7 / 같음
정책: DB 6 / 파일 6 / 같음
함수 실행 권한: DB 21 / 파일 21 / 같음
함수 권한 거두기: DB 32 / 파일 32 / 같음
테이블 권한: DB 6 / 파일 6 / 같음
열 권한: DB 4 / 파일 4 / 같음
합계 180
```
