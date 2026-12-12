<!-- 작성: 2026-12-13 00:47 KST (고치기 전 측정. 고친 뒤 결과는 아래에 덧붙임) -->

# E45 화면 이탈 기록 빈틈 고침

- 사용자 지시(2026-12-13): 빈틈 2가지를 고치고, 새로 고침 이탈 오류(E38)가 다시 생기지 않게 하며, 실제 브라우저에서 구분해 검증
- 고치기 전 코드: 60818f9(이탈 코드는 bae5c31부터 같음). 배포 앱에서 확인한 것은 E44 라
- 시험대: `E45-leave-lab.mjs`. 별도 프로필의 실제 Chrome을 띄워 실제 `AttemptForm`을 열고(로그인 없는 임시 화면 `app/leave-lab`, 커밋하지 않음) 이탈 기록 요청 수를 셈. 탭 전환·닫기·새로 고침은 크롬 조종 명령(CDP)으로 함. Playwright와 달리 `blur`·`visibilitychange`가 실제로 옴

## 고치기 전 측정(`npm run build` + `next start`)
```
브라우저: Chrome/158.0.8127.108, 앱: http://localhost:3100
맞음 | 01 처음 열고 가만히 있음 | 바람 0 | 실제 0
   이벤트: 
맞음 | 02 새로 고침 3번 | 바람 0 | 실제 0
   이벤트: /leave-lab:beforeunload > /leave-lab:pageshow(persisted=false) > /leave-lab:visibilitychange=visible > /leave-lab:focus > /leave-lab:beforeunload > /leave-lab:focus > /leave-lab:pageshow(persisted=false) > /leave-lab:beforeunload > /leave-lab:focus > /leave-lab:pageshow(persisted=false)
틀림 | 03 location.reload() 2번 | 바람 0 | 실제 1
   이벤트: /leave-lab:beforeunload > /leave-lab:focus > /leave-lab:pageshow(persisted=false) > /leave-lab:blur > /leave-lab:beforeunload > /leave-lab:pageshow(persisted=false) > /leave-lab:focus
맞음 | 04 느린 새로 고침(응답 3초 늦음) | 바람 0 | 실제 0
   이벤트: /leave-lab:beforeunload > /leave-lab:blur > /leave-lab:focus > /leave-lab:focus > /leave-lab:pageshow(persisted=false)
맞음 | 05 아주 느린 새로 고침(응답 8초 늦음) | 바람 0 | 실제 0
   이벤트: /leave-lab:beforeunload > /leave-lab:focus > /leave-lab:pageshow(persisted=false)
맞음 | 06 다른 탭에 갔다 옴 | 바람 1 | 실제 1
   이벤트: /leave-lab:blur > /leave-lab:visibilitychange=hidden > /leave-lab:visibilitychange=visible > /leave-lab:focus
맞음 | 07 다른 탭에 2번 갔다 옴 | 바람 2 | 실제 2
   이벤트: /leave-lab:blur > /leave-lab:visibilitychange=hidden > /leave-lab:visibilitychange=visible > /leave-lab:focus > /leave-lab:blur > /leave-lab:visibilitychange=hidden > /leave-lab:focus > /leave-lab:visibilitychange=visible
맞음 | 08 새 창을 열었다 돌아옴 | 바람 1 | 실제 1
   이벤트: /leave-lab:blur > /leave-lab:focus
틀림 | 09 로고로 나갔다가 돌아옴 | 바람 1 | 실제 0
   이벤트: 
틀림 | 10 로고로 나가 있는 동안 탭 전환, 돌아옴 | 바람 1 | 실제 0
   이벤트: /:blur > /:visibilitychange=hidden > /:visibilitychange=visible > /:focus
틀림 | 11 로고로 나갔다 돌아온 뒤 새로 고침 | 바람 1 | 실제 0
   이벤트: /leave-lab:beforeunload > /leave-lab:focus > /leave-lab:pageshow(persisted=false)
틀림 | 12 탭을 닫고 새 탭에서 다시 엶 | 바람 1 | 실제 0
   이벤트: /leave-lab:beforeunload > /leave-lab:pagehide(persisted=false) > /leave-lab:visibilitychange=hidden > /leave-lab:focus > /leave-lab:pageshow(persisted=false)
틀림 | 13 탭을 닫고 새 탭에서 연 뒤 새로 고침 2번 | 바람 1 | 실제 0
   이벤트: /leave-lab:beforeunload > /leave-lab:pagehide(persisted=false) > /leave-lab:visibilitychange=hidden > /leave-lab:focus > /leave-lab:pageshow(persisted=false) > /leave-lab:beforeunload > /leave-lab:focus > /leave-lab:pageshow(persisted=false) > /leave-lab:beforeunload > /leave-lab:focus > /leave-lab:pageshow(persisted=false)
맞음 | 14 다른 탭으로 간 뒤 응시 탭을 닫고 다시 엶(나간 것은 한 번) | 바람 1 | 실제 1
   이벤트: /leave-lab:blur > /leave-lab:visibilitychange=hidden > /leave-lab:beforeunload > /leave-lab:pagehide(persisted=false) > /leave-lab:focus > /leave-lab:pageshow(persisted=false)
맞음 | 15 주소창으로 첫 화면에 갔다가 주소로 돌아옴 | 바람 1 | 실제 1
   이벤트: /leave-lab:beforeunload > /:focus > /:focus > /:pageshow(persisted=false) > /:beforeunload > /leave-lab:focus > /leave-lab:focus > /leave-lab:pageshow(persisted=false)
맞음 | 16 주소창으로 첫 화면에 갔다가 뒤로 가기 | 바람 1 | 실제 1
   이벤트: /leave-lab:beforeunload > /:focus > /:focus > /:pageshow(persisted=false) > /:beforeunload > /leave-lab:focus > /leave-lab:pageshow(persisted=false) > /leave-lab:beforeunload > /leave-lab:pagehide(persisted=true) > /leave-lab:visibilitychange=hidden > /leave-lab:visibilitychange=visible > /leave-lab:pageshow(persisted=true)
틀림 | 17 주소창으로 첫 화면에 가서 거기서 새로 고침한 뒤 앱 링크로 돌아옴 | 바람 1 | 실제 0
   이벤트: /leave-lab:beforeunload > /:focus > /:focus > /:pageshow(persisted=false) > /:beforeunload > /:focus > /:pageshow(persisted=false)
틀림 | 18 새로 고침을 누르고 바로 멈춘 뒤 6초 있다가 탭 전환 | 바람 1 | 실제 0
   이벤트: /leave-lab:beforeunload > /leave-lab:blur > /leave-lab:visibilitychange=hidden > /leave-lab:visibilitychange=visible > /leave-lab:focus
맞음 | 19 같은 응시를 새 탭에 하나 더 열었다가 그 탭을 닫고 원래 탭을 새로 고침 | 바람 1 | 실제 1
   이벤트: /leave-lab:blur > /leave-lab:visibilitychange=hidden > /leave-lab:focus > /leave-lab:pageshow(persisted=false) > /leave-lab:beforeunload > /leave-lab:pagehide(persisted=false) > /leave-lab:visibilitychange=hidden > /leave-lab:visibilitychange=visible > /leave-lab:focus > /leave-lab:beforeunload > /leave-lab:focus > /leave-lab:pageshow(persisted=false)
합계: 틀림 8개
```

- 09~13: E44에서 본 빈틈 2가지가 재현됨
- **새로 찾은 빈틈 2가지(클로드 오류, bae5c31)**
  - 17: 주소창으로 나간 첫 화면에서 새로 고침한 뒤 앱 링크로 돌아오면, 그 문서의 이동 종류가 `reload`라 응시 화면을 새로 고친 것으로 잘못 봄
  - 18: 새로 고침을 누르고 바로 멈추면 「내리는 중」 표시가 꺼지지 않아 그 뒤의 탭 전환을 모두 세지 않음
- 03의 1번: 화면이 다 열린 뒤 `blur`가 따로 옴. 새로 고침만 6번씩 되풀이한 33번 가운데 1번 더 나옴. 원인은 고친 뒤 측정에서 맨 앞 창을 함께 기록해 가림
- 순서 확인: 이 크롬은 페이지를 내릴 때 `pagehide` 다음에 `visibilitychange(hidden)`을 보냄
