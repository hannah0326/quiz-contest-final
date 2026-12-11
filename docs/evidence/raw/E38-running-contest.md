<!-- 작성: 2026-12-12 02:55 KST -->
# E38 진행 중 대회(시험용 대회5)에서 응시 화면 점검과 직접 요청 보충

- 배포 21c3d61. 대회5 id `9802fc38-a429-4253-83de-c2e8e1e9706b`, 02:50~03:00 KST, 테스트출제자, 대회4의 자료·승인 문항 5개 복사(Supabase MCP로 넣음, 사용자 지시 「대회5 만들어」, 정리 대상)
- 도구: Playwright MCP(player 탭 응시자1, 표지 점검 코드 `scripts/testid-check.js`), Supabase MCP(DB 대조), 사용자 크롬 콘솔(`scripts/direct-request-running.js`)

## 가. 응시자1 화면(Playwright)

| 시각 | 확인 | 결과 |
|---|---|---|
| 02:46 | 시작 전 대회 화면(로그인 풀린 상태) | 「상태: 시작 전」, 표지 leaderboard-link·build-sha·submitter, ② 없음(`img/E38-1`) |
| 02:50:08 | `start-attempt` 누름 | 응시 화면, 문항 5·선택지 20, 「남은 시간」 |
| 02:50 | 응시 화면 표지 점검 | ① attempt-question, answer-choice, submit-answers, build-sha, submitter ② 없음(`img/E38-2`) |
| 02:50 | 새로 고침(S10) | 같은 주소·같은 문항 순서·같은 선택지 순서 |
| 02:50:40 | 답 고르고 `submit-answers`(S09) | 「제출: 답안을 냈음. 내 점수 4점」(일부러 1개 틀림), 다시 제출 단추 disabled(`img/E38-3~4`) |
| 02:51 | 공개 전 내 답안(S12, 공고 2.6.7항) | my-score 4, my-answer-row 5, 줄 안에 정답·맞음·틀림·✓ 0, correct-choice 0, 「정답 공개 시각: 03:05」는 줄 밖(`img/E38-5`) |
| 02:51 | 대회 화면(진행 중) | my-answers-link, leaderboard-link 표지, ② 없음(`img/E38-6`) |
| 02:51 | 응시 목록 주소를 응시자로 열기 | 「막힘: 대회를 연 출제자만 응시 목록을 볼 수 있음」(`img/E38-7`) |

- DB 대조: started 02:50:08, submitted 02:50:40, score 4, is_late false, leave_count 2
- E38-6·7은 출제자 화면을 찍으려 했으나 첫 탭도 응시자1로 로그인돼 있어 응시자 화면이 찍힘(파일 이름을 그에 맞게 바꿈)

## 나. 사용자 직접 요청(크롬, 응시자1, 02:53:31) — `img/E38-8`

```
R05 | 응시한 대회5에 qz_start_attempt 다시 | 기대: 막힘(이미 응시) | 결과: 400 P0001 막힘: 이 대회에는 이미 응시함 | 통과
R09 | 공개 전 qz_my_answers(대회5) | 기대: revealed=false, 정답 칸 모두 null | 결과: 200 revealed=false 점수=4 행 5개, 정답 칸 채워진 행 0개, 행 키 ["body","question_id","my_choice_text","correct_choice_text"] | 통과
```

- E37에서 「대회가 끝남」으로 먼저 막혔던 R05와 배포에서 못 했던 R09를 확인함

## 다. 발견(고치지 않고 사용자에게 알림)

1. **새로 고침이 이탈로 셈**: 탭을 바꾸지 않았는데 leave_count 2. 이 응시에서 한 일은 새로 고침 2번(시작 직후 점검 코드의 reload, 다음 점검 코드의 reload)뿐. 페이지를 내릴 때 브라우저가 `visibilitychange`(hidden)를 보내고 `AttemptForm.tsx` 62~81행이 이를 이탈로 기록하는 것으로 추정. 공고 2.2절 8번(12/4판 PDF 4쪽에서 확인)은 이탈을 「응시 중 응시 화면을 벗어난 횟수(다른 탭이나 창으로 옮겨 감)」로 적고 「이 횟수는 점수에 영향을 주지 않음」이라 함
2. **응시 화면에 `<main>` 2개**: 레이아웃의 `main.site-main` 안에 응시 화면의 `main`이 또 있음. 기능 영향은 없고 HTML 구조 문제

### 다-1 고치기 전 증거(클로드 오류, 사용자 지시 「고쳐(증거 먼저)」)
- 가. 틀린 코드: 07b574f(과제 13 응시 화면, 2026-12-11 02:48)에서 넣은 `AttemptForm.tsx`의 이탈 기록. `visibilitychange`가 `hidden`이면 무조건 이탈로 셈. 새로 고침·주소 이동으로 페이지를 내릴 때도 브라우저가 `hidden`을 보내는 것을 따로 다루지 않음
- 나. 재현: 위 가의 배포 응시(02:50:08 시작)에서 탭을 바꾸지 않고 새로 고침만 2번 → 화면 「응시 화면을 2번 벗어났습니다」, DB leave_count 2, 출제자 응시 목록 leave-count 2(`img/E38-2`, `img/E38-11`)
- 다. 고친 커밋과 결과는 이 파일 끝에 적음

## 라. 출제자(테스트출제자) 쪽

- 사용자 직접 요청(크롬, 테스트출제자, 02:56:15) — `img/E38-9`
```
R04 | 시작한 대회5에 앞날 시각으로 qz_update_contest | 기대: 막힘(시작한 대회) | 결과: 400 P0001 막힘: 시작한 대회는 고칠 수 없음 | 통과
```
  - E37에서 입력 검사(「시작 시각은 지금 이후여야 함」)로 먼저 막혔던 것을 앞날 시각으로 보내 시작 잠금까지 확인함
- Playwright(player 탭에 사용자가 테스트출제자로 로그인, 02:57:43)
  - 진행 중 대회5 출제자 화면: 표지 leaderboard-link·build-sha·submitter, 단추 0개(대회 고치기·자료·문항·승인 단추 없음, S04), ② 없음(`img/E38-10`)
  - 응시 목록: 「응시자1 | 02:50 | 02:50 | 제출 | 2」, 표지 leave-count(값 2 = DB leave_count 2), ② 없음(`img/E38-11`)
- 같은 점검을 첫 탭에서 먼저 돌렸으나 그 탭이 응시자1이라 응시자 화면(막힘)이 나옴. 캡처는 player 탭 결과로 덮어씀

## 마. 결론
- E37에서 배포로 못 본 3가지(R04 시작 잠금, R05 이미 응시, R09 공개 전 정답 칸) 모두 통과
- 응시 중 화면(S09·S10·S12 공개 전, 표지 점검)과 출제자 쪽(S04, 응시 목록 leave-count) 통과
- 남은 결정: 다의 1(새로 고침을 이탈로 셈), 2(`<main>` 2개)를 고칠지
- 이번에 못 한 것: S11 지각 제출(다른 응시자 계정이 필요, E31에서 배포로 확인함), S15 실제 탭 전환 이탈(Playwright로 못 잼, E31에서 사용자 크롬으로 확인함)

## 바. 고친 뒤(사용자 지시 「고쳐(증거 먼저)」, 03:03~03:14)
- 증거 커밋 6f7bc26 뒤 시험 먼저: `tests/unit/attempt.test.ts`에 `leaveOnReturn` 5개 → `leaveOnReturn is not a function`으로 5개 실패(RED)
- 고침: `lib/attempt.ts` `leaveOnReturn`, `AttemptForm.tsx`가 페이지를 내리는 중(beforeunload·pagehide)의 hidden은 세지 않고, 그 탭 sessionStorage에 적어 두었다가 다시 열 때 새로 고침이 아니면 1번 셈. 뒤로 가기 캐시(pageshow persisted)도 셈
- 검사: vitest 74/74(8개 파일), tsc 0, eslint 0, `npm run build` 성공
- 로컬 앱(고친 코드, 같은 Supabase)에서 시험용 대회6(03:13~03:28, id 79dd5084…), 응시자1(사용자가 앱 안 브라우저에서 로그인), 03:13:13 시작

| 한 일 | navigation type | 화면 | DB leave_count | 기대 |
|---|---|---|---|---|
| 응시 시작 직후 | — | 0번 | — | 0 |
| 새로 고침 2번(`location.reload()`) | reload | 0번 | 0 | 0(고침 전에는 2) |
| 같은 탭에서 첫 화면으로 갔다가 응시 주소로 돌아옴 | navigate | 1번 | — | +1 |
| 새 탭을 열어 앞으로 띄웠다가 응시 탭으로 돌아옴 | — | 2번 | 2 | +1 |

- 캡처: `img/E38-12-local-fixed-leave2.jpg`(앱 안 브라우저, 「2번 벗어났습니다」)
- 대회6 응시는 내지 않고 둠(마감 전 정리 대상)
- 배포: 사용자 지시 「푸시하고 배포해」로 bae5c31을 feat/quiz-app·main에 push, 03:18:51 배포 앱 build-sha bae5c31 확인
- 배포 앱(Playwright 첫 탭, 응시자1, 03:19): 대회6의 내지 않은 응시 화면을 열고 새로 고침 2번 → 처음 4번, 새로 고침 1·2 뒤에도 4번, DB leave_count 4(`img/E38-13-deploy-reload-no-leave.png`). 새로 고침이 세지지 않음 확인
- 확인 못 한 것: 로컬 확인(03:14, 2번) 뒤 배포 확인 전까지 2번이 더 세짐. 그 사이 앱 안 브라우저의 응시 탭이 열린 채로 있었고, 클로드가 새 탭을 닫음(tab-3)·사용자가 다른 창을 씀. 이것이 탭 전환·창 포커스 잃음(blur)으로 세진 것으로 보이나 어느 동작인지는 가리지 못함

