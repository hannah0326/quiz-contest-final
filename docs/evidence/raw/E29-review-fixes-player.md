<!-- 작성: 2026-12-11 03:39 KST -->
# E29 과제 13 리뷰(보안 5·QA 1) 받아들인 지적 고치기

- 리뷰: `docs/review/security-review-05-player.md`(S1), `docs/review/qa-review-01-player.md`(Q1~Q7). 미수용(S2·S3·Q8·Q9) 이유는 각 리뷰 문서 「사용자 결정」
- 고치기 전 커밋: 아래 출력의 git log -1(태그 QUIZ_13_03)

## 고치기 전 상태(공고 3.3절 나, 2026-12-11 03:39 KST, 한 출력)
```
35da905 docs: 과제 13 보안 리뷰 5·QA 리뷰 1 결과와 결정(미수용 이유), 고치기 전 상태
QUIZ_13_03
--- Q1 오류 무시
app/contests/[id]/PlayerPanel.tsx:22:  const { data } = await supabase.rpc('qz_my_attempt', { p_contest_id: contestId });
app/contests/[id]/attempt/page.tsx:20:  const { data } = await supabase.rpc('qz_my_attempt', { p_contest_id: id });
30:    return <p data-testid="result">{error?.message.startsWith('막힘') ? error.message : '막힘: 대회가 없음'}</p>;
--- Q2·Q4 try/catch 없음
app/contests/[id]/StartAttemptButton.tsx:21:            const r = await startAttempt(contestId);
app/contests/[id]/attempt/AttemptForm.tsx:48:      recordLeave(attemptId).then((n) => {
app/contests/[id]/attempt/AttemptForm.tsx:65:      const r = await submitAttempt(attemptId, answers);
app/contests/[id]/StartAttemptButton.tsx:0
app/contests/[id]/attempt/AttemptForm.tsx:0
--- Q3 r.ok일 때만 잠금
67:      if (r.ok) {
--- Q5·S1 Next 서버 시각
49:  const serverNow = new Date(Date.now()).toISOString();
--- Q6 초 내림
14:  return Math.max(0, Math.floor(ms / 1000));
--- Q7 벽시계
45:      const now = Date.now();
```

## RED(시험 먼저, 원문)
- 단위 시험(`tests/unit/attempt.test.ts`, 바뀐 명세: ms 계산·올림 초·지각 경계·오류 문구·던짐 처리·이미 제출):
```
     × 마감 시각에서 지금 서버 시각을 뺌 2ms
     × 요청 0ms, 응답 200ms, 지금 1200ms면 서버 시각 + 100 + 1000 0ms
     × 분:초 두 자리 2ms
     × 1초 미만이 남으면 0:01(아직 지각 아님), 지나면 0:00 1ms
     × 남은 ms가 0보다 작을 때만 지각 0ms
     × 「막힘」으로 시작하는 DB 메시지는 그대로 0ms
     × 그 밖의 오류는 「실패」(연결 실패 등을 「막힘」으로 속이지 않음) 0ms
     × 주소의 대회 id 형식이 틀리면(22P02) 지정한 막힘 문구 0ms
     × 성공하면 그 값 0ms
     × 던지면 대신할 값 0ms
     × 「막힘: 이미 제출한 응시임」이면 참 0ms
⎯⎯⎯⎯⎯⎯ Failed Tests 11 ⎯⎯⎯⎯⎯⎯⎯
      Tests  11 failed | 6 passed (17)
```
- DB 시험 08(`supabase/tests/08_server_time.sql`, db-test 스킬로 실행):
```
ERROR:  42883: function qz_server_now() does not exist
```

## 고침(2026-12-11 03:44 KST)
- DB: `supabase/migrations/008_server_time.sql` 적용(apply_migration). `qz_get_attempt`에 `server_now`(DB now()) 추가(005 본문과 차이는 이 한 줄과 search_path의 pg_temp뿐, diff로 확인), `qz_server_now()` 새로 만듦(로그인한 사용자만)
- S1·Q5: 응시 화면이 DB 시각(server_now)으로 시작하고, 화면이 열리면 `serverTime()` 서버 액션으로 DB 시각을 다시 받아 왕복 시간의 반을 더해 맞춤(`estimateServerNow`)
- Q6: 남은 시간은 ms로 계산, 화면은 올림 초(1초 미만 남으면 0:01), 「지각」 안내는 마감이 지난 뒤(ms < 0, DB의 `now() > 마감`과 같은 경계)
- Q1: `rpcErrorText`. 대회 화면·PlayerPanel·응시 화면이 DB 오류를 「막힘」(DB 막힘, 틀린 id 22P02)과 「실패」로 나눔. PlayerPanel은 오류면 응시 단추를 숨김
- Q2·Q4: `runAction`으로 서버 액션이 던져도 result에 「실패: 서버에 연결하지 못함. 다시 눌러 주세요」, 이탈 기록 실패는 처리되지 않은 오류로 남기지 않음
- Q3: 「막힘: 이미 제출한 응시임」을 받으면 이 탭도 잠금
- Q7: 이탈 1초 거르기에 `performance.now()`

## GREEN(원문 요약)
- 단위 시험 17/17(attempt.test.ts), 전체 vitest 61/61, tsc 0, eslint 0, `next build` 성공
- DB 시험 08: `ok 1 - qz_get_attempt가 server_now를 돌려줌 / ok 2 - server_now는 DB 시각(now()) / ok 3 - qz_server_now()는 DB 시각 / ok 4 - 로그인한 사용자는 qz_server_now 실행 가능 / ok 5 - 외부인은 qz_server_now 실행 못 함` 5/5
- DB 시험 05(바꾼 qz_get_attempt를 쓰는 응시 시험) 다시 실행 37/37

## 고친 뒤 화면 확인(2026-12-11 03:50 KST, 앱 안 브라우저, 응시자1은 사용자 로그인·조작은 클로드, 시험용 대회3)
- Q1: `/contests/not-a-uuid` → `["막힘: 대회가 없음"]`(캡처 `img/E29-1-invalid-id-blocked.jpg`), `/contests/00000000-…-000000000000` → `["막힘: 대회가 없음"]`, `/contests/not-a-uuid/attempt` → `["막힘: 대회가 없음 대회 화면으로"]`. 「실패」 쪽(연결 끊김)은 화면에서 재현하지 않고 단위 시험으로만 확인
- 시작 전 응시 시작 → `["막힘: 대회가 아직 시작하지 않음"]`(공고 2.4절, 캡처 `img/E26-5-start-before-blocked.jpg`)
- S1·Q5: 응시 시작 직후 화면 `남은 시간: 4:58`(브라우저 시각 18:49:25.136Z) / 같은 때 DB `db_now 03:49:25.80, deadline 03:54:22.50, remaining_sec 297` → 1초 안에서 맞음
- Q3: 두 번째 탭(tab-3)에서 같은 응시를 열어 둔 채 첫 탭에서 제출 → 첫 탭 `["제출: 답안을 냈음. 내 점수 4점"]`(캡처 `img/E29-2-submit-result-visible.jpg`, result가 보이게 스크롤함) → 두 번째 탭 제출 전 `{"beforeDisabled":false,"enabledChoices":20}`, 누른 뒤 `{"enabledChoices":0,"link":true,"results":["막힘: 이미 제출한 응시임"],"submitDisabled":true}`(캡처 `img/E29-3-second-tab-locked.jpg`)
- Q2·Q4·Q6·Q7: 화면에서 재현하기 어려워 단위 시험으로 확인(네트워크 끊김, 0.5초 남음, 시계 역행)

## 커밋
- 가(고치기 전): 35da905, 태그 QUIZ_13_03
- 다(고친 코드): cc118ba
