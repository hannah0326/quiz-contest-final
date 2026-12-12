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

## 고침(2026-12-13 01:05 KST 기록)
- `lib/leave.ts`(새 파일): 이벤트 순서를 받아 세는 규칙. `AttemptForm.tsx`는 이벤트를 넘기기만 함
- 시험 먼저: `tests/unit/leave.test.ts` 13개. 빈 틀로 돌려 8개 실패(세야 하는 것), 5개는 「세지 않음」이라 빈 틀에서도 통과 → 고친 뒤 13/13, 전체 93/93, tsc 0, eslint 0, build 성공

## 고친 뒤 측정: Chrome(배포와 같은 방식의 빌드)
```
브라우저: Chrome/158.0.8127.108, 앱: http://localhost:3100
맞음 | 01 처음 열고 가만히 있음 | 바람 0 | 실제 0
맞음 | 02 새로 고침 3번 | 바람 0 | 실제 0
맞음 | 03 location.reload() 2번 | 바람 0 | 실제 0
맞음 | 04 느린 새로 고침(응답 3초 늦음) | 바람 0 | 실제 0
맞음 | 05 아주 느린 새로 고침(응답 8초 늦음) | 바람 0 | 실제 0
맞음 | 06 다른 탭에 갔다 옴 | 바람 1 | 실제 1
맞음 | 07 다른 탭에 2번 갔다 옴 | 바람 2 | 실제 2
맞음 | 08 새 창을 열었다 돌아옴 | 바람 1 | 실제 1
맞음 | 09 로고로 나갔다가 돌아옴 | 바람 1 | 실제 1
맞음 | 10 로고로 나가 있는 동안 탭 전환, 돌아옴 | 바람 1 | 실제 1
맞음 | 11 로고로 나갔다 돌아온 뒤 새로 고침 | 바람 1 | 실제 1
맞음 | 12 탭을 닫고 새 탭에서 다시 엶 | 바람 1 | 실제 1
맞음 | 13 탭을 닫고 새 탭에서 연 뒤 새로 고침 2번 | 바람 1 | 실제 1
맞음 | 14 다른 탭으로 간 뒤 응시 탭을 닫고 다시 엶(나간 것은 한 번) | 바람 1 | 실제 1
맞음 | 15 주소창으로 첫 화면에 갔다가 주소로 돌아옴 | 바람 1 | 실제 1
맞음 | 16 주소창으로 첫 화면에 갔다가 뒤로 가기 | 바람 1 | 실제 1
틀림 | 17 주소창으로 첫 화면에 가서 거기서 새로 고침한 뒤 앱 링크로 돌아옴 | 바람 1 | 실제 2
맞음 | 18 새로 고침을 누르고 바로 멈춘 뒤 6초 있다가 탭 전환 | 바람 1 | 실제 1
맞음 | 19 같은 응시를 새 탭에 하나 더 열었다가 그 탭을 닫고 원래 탭을 새로 고침 | 바람 1 | 실제 1
맞음 | 20 새로 고침하자마자(응답 3초) 다른 탭에 갔다 옴 | 바람 1 | 실제 1
맞음 | 21 탭을 닫고 새 탭에서 연 뒤 탭 전환, 로고 이동까지 | 바람 3 | 실제 3
합계: 틀림 1개
```
- 17의 1번 많음: `blur` 00:51:45.430, 윈도우의 맨 앞 창이 크롬 → Claude 앱으로 바뀐 때 00:51:45.492. 측정 중에 실제 창 전환이 섞인 것. 3번 다시 재니 모두 맞음
- 고치기 전 03의 `blur`도 같은 원인일 가능성이 크지만, 그때는 맨 앞 창을 기록하지 않아 확정할 수 없음

되풀이(Chrome)
```
8번 | 맞음 | 02 새로 고침 3번 | 바람 0 | 실제 0
8번 | 맞음 | 03 location.reload() 2번 | 바람 0 | 실제 0
3번 | 맞음 | 17 주소창으로 첫 화면에 가서 거기서 새로 고침한 뒤 앱 링크로 돌아옴 | 바람 1 | 실제 1
```

## 고친 뒤 측정: Edge
```
브라우저: Edg/159.0.4402.55, 앱: http://localhost:3100
맞음 | 01 처음 열고 가만히 있음 | 바람 0 | 실제 0
틀림 | 02 새로 고침 3번 | 바람 0 | 실제 1
틀림 | 03 location.reload() 2번 | 바람 0 | 실제 1
맞음 | 04 느린 새로 고침(응답 3초 늦음) | 바람 0 | 실제 0
틀림 | 05 아주 느린 새로 고침(응답 8초 늦음) | 바람 0 | 실제 1
맞음 | 06 다른 탭에 갔다 옴 | 바람 1 | 실제 1
맞음 | 07 다른 탭에 2번 갔다 옴 | 바람 2 | 실제 2
맞음 | 08 새 창을 열었다 돌아옴 | 바람 1 | 실제 1
맞음 | 09 로고로 나갔다가 돌아옴 | 바람 1 | 실제 1
맞음 | 10 로고로 나가 있는 동안 탭 전환, 돌아옴 | 바람 1 | 실제 1
맞음 | 11 로고로 나갔다 돌아온 뒤 새로 고침 | 바람 1 | 실제 1
맞음 | 12 탭을 닫고 새 탭에서 다시 엶 | 바람 1 | 실제 1
맞음 | 13 탭을 닫고 새 탭에서 연 뒤 새로 고침 2번 | 바람 1 | 실제 1
맞음 | 14 다른 탭으로 간 뒤 응시 탭을 닫고 다시 엶(나간 것은 한 번) | 바람 1 | 실제 1
맞음 | 15 주소창으로 첫 화면에 갔다가 주소로 돌아옴 | 바람 1 | 실제 1
맞음 | 16 주소창으로 첫 화면에 갔다가 뒤로 가기 | 바람 1 | 실제 1
맞음 | 17 주소창으로 첫 화면에 가서 거기서 새로 고침한 뒤 앱 링크로 돌아옴 | 바람 1 | 실제 1
틀림 | 18 새로 고침을 누르고 바로 멈춘 뒤 6초 있다가 탭 전환 | 바람 1 | 실제 0
맞음 | 19 같은 응시를 새 탭에 하나 더 열었다가 그 탭을 닫고 원래 탭을 새로 고침 | 바람 1 | 실제 1
틀림 | 20 새로 고침하자마자(응답 3초) 다른 탭에 갔다 옴 | 바람 1 | 실제 0
맞음 | 21 탭을 닫고 새 탭에서 연 뒤 탭 전환, 로고 이동까지 | 바람 3 | 실제 3
합계: 틀림 5개
```
- 틀림 5개는 측정 중 ChatGPT·파일 탐색기·Claude 창이 앞으로 나온 때와 겹침(예: `blur` 00:56:18.232 ↔ ChatGPT 00:56:18.247, `blur` 00:56:56.064 ↔ ChatGPT 00:56:56.107). 18·20은 시작 전에 이미 다른 창이 앞에 있어 나가 있는 상태로 잰 것으로 보임
- 5개를 3번씩 다시 잰 결과
```
3번 | 맞음 | 02 새로 고침 3번 | 바람 0 | 실제 0
3번 | 맞음 | 03 location.reload() 2번 | 바람 0 | 실제 0
3번 | 맞음 | 05 아주 느린 새로 고침(응답 8초 늦음) | 바람 0 | 실제 0
3번 | 맞음 | 18 새로 고침을 누르고 바로 멈춘 뒤 6초 있다가 탭 전환 | 바람 1 | 실제 1
3번 | 맞음 | 20 새로 고침하자마자(응답 3초) 다른 탭에 갔다 옴 | 바람 1 | 실제 1
```
- 이 일로 「다른 프로그램 창으로 가면 셈」도 실제로 확인됨

## 개발 모드(StrictMode가 화면을 두 번 붙임)
```
맞음 | 01 처음 열고 가만히 있음 | 바람 0 | 실제 0
맞음 | 02 새로 고침 3번 | 바람 0 | 실제 0
맞음 | 09 로고로 나갔다가 돌아옴 | 바람 1 | 실제 1
맞음 | 12 탭을 닫고 새 탭에서 다시 엶 | 바람 1 | 실제 1
```

## 아직 확인하지 못한 것
- 배포 앱에서 로그인한 응시로 DB·출제자 화면까지 맞는지(시험대는 로그인이 없어 요청 수만 셈) → 푸시 뒤 확인함, 모두 맞음(E46)
- Safari·Firefox·휴대전화 브라우저, 닫은 탭 되살리기(Ctrl+Shift+T): 재지 않음
- 새로 고침과 탭 닫기는 크롬 조종 명령으로 함. 사람이 단추를 누른 것은 아님
- 설계상 한계는 DESIGN 4절에 적음
