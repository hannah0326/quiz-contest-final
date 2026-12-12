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
