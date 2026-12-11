<!-- 작성: 2026-12-12 01:52 KST -->
# E36 외부인이 응시 목록 주소를 열면 「막힘」이 아니라 「실패」가 나옴(클로드 오류, 과제 14-4 점검에서 발견)

## 가. 틀린 결과
- 코드: `app/contests/[id]/attempts/page.tsx:15-17`(커밋 b41e9d6, 2026-12-10 과제 11)
  ```tsx
  if (error) {
    return <p data-testid="result">{error.message.startsWith('막힘') ? error.message : '실패: 응시 목록을 읽지 못함'}</p>;
  }
  ```
- DB: `supabase/migrations/006_results.sql:92` `revoke execute on function public.qz_attempt_list(uuid) from public, anon;` → 외부인은 함수 실행 자체가 권한 오류로 막힘(has_function_privilege anon false, authenticated true, E35)
- 그래서 권한 오류가 「막힘」으로 시작하지 않아 화면은 「실패」로 바꿔 보임
- 배포 앱(build-sha fddc027)에서 외부인으로 `/contests/18afa169-…/attempts`를 열면 result 「실패: 응시 목록을 읽지 못함」(Playwright MCP 외부인 탭, `img/E36-2-before-anon-attempts-fail.png`)
- 같은 앱의 다른 로그인 전용 화면(/attempt, /my, /onboarding, /contests/new)은 외부인을 /login으로 보냄. 응시 목록만 빠짐
- 보안: DB가 막고 있어 응시 목록이 새지는 않음. 문제는 화면 표시

## 나. 공고 근거(12/4판 PDF)
- 2.4절(5쪽, `img/E36-1-notice-pdf-p5-blocked.png`): 「앱은 규칙에서 금지한 동작의 단추를 숨기거나, 누를 수 없게 하거나, 누르면 result에 「막힘」을 보여 줌」, 「3가지 가운데 어느 방식이든 막은 것으로 간주함」, 「규칙에서 금지한 요청은 서버나 DB가 막아야 함」
- 2.6.6항 result(7쪽, `img/E35-1-notice-pdf-p7-unapprove.png`): 「AI 초안 실패의 결과는 「실패」로 시작함」. 「실패」는 AI 초안 실패에 쓰는 낱말이라, 막은 동작에 「실패」를 보이면 채점 프로그램이 막힘으로 보지 않을 수 있음
- 2.1절: 외부인은 대회 목록, 대회 화면, 순위표만 볼 수 있어야 함

## 사용자 질문: 로그인 화면으로 보내는 방식이 막힘 조건에 맞나
- 2.4절의 3가지(숨김, 누를 수 없음, result 「막힘」)는 「금지한 동작의 단추」의 화면 표시 기준임. 외부인 대회 화면에는 「응시 목록」 링크가 원래 없으므로(E35 외부인 대회1: leaderboard-link만) 단추는 이미 「숨김」 방식으로 막혀 있음
- 그러나 주소를 직접 연 경우 로그인 화면으로 보내기는 3가지 가운데 어느 것도 글자 그대로는 아님. 채점 프로그램이 그 주소에서 result 「막힘」을 찾는다면 로그인 화면에는 result가 없어 통과를 보장하지 못함
- 판단: 이 화면에서 result에 「막힘」을 보이는 쪽이 2.4절 세 번째 방식과 글자 그대로 맞고, 응시자가 같은 주소를 열 때(「막힘: 대회를 연 출제자만 응시 목록을 볼 수 있음」)와도 같은 모양임. 앞서 클로드가 제안한 「로그인 화면으로 보내기」 대신 이 방식으로 고침
- 다른 로그인 전용 화면의 /login 보내기는 이번에 바꾸지 않음(사용자에게 알림)

## 다. 고침(2026-12-12 01:54 KST)
- 고치기 전 증거 커밋: ba7639e(14-4 점검 결과), 73e679d(이 파일 가·나)
- 시험 먼저: `tests/unit/attempt.test.ts`에 `attemptListBlockText` 2건 → RED(함수 없음)
```
    ⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
     FAIL  tests/unit/attempt.test.ts > attemptListBlockText > 로그인하지 않았으면 「막힘」으로 시작하는 문구
    TypeError: attemptListBlockText is not a function
     FAIL  tests/unit/attempt.test.ts > attemptListBlockText > 로그인했으면 막지 않음(출제자인지는 DB 함수가 가림)
```
- 고침: `lib/attempt.ts` `attemptListBlockText(me)`(로그인 안 했으면 「막힘: 로그인한 출제자만 응시 목록을 볼 수 있음」), `app/contests/[id]/attempts/page.tsx`가 DB 함수를 부르기 전에 getMe로 확인해 그 문구를 result에 보임. 로그인한 사람의 출제자 확인은 그대로 DB 함수(qz_attempt_list)가 함. DB·권한은 바꾸지 않음
- GREEN: attempt.test.ts 19/19, 전체 vitest 69/69, tsc 0, eslint 0(점검 코드 파일의 경고 1개도 고침), 빌드 성공
- 표지: result가 1곳 늘어난 것 말고 HEAD와 같음
- 로컬 확인(Playwright 외부인 탭): 대회4 응시 목록 → 「막힘: 로그인한 출제자만 응시 목록을 볼 수 있음」, 표지 result·build-sha·submitter, 틀린 id(not-a-uuid)도 같은 막힘, 순위표·첫 화면은 그대로(`img/E36-3-after-local-anon-attempts-blocked.png`)
- 로컬 확인(앱 안 브라우저, 테스트출제자): 대회4 응시 목록 「응시자1 | 지각 | 5」, leave-count 5 그대로
- 배포 확인(main fddc027..21c3d61, build-sha 21c3d61, Playwright MCP 3개 탭): 외부인 대회4 응시 목록·틀린 id 모두 「막힘: 로그인한 출제자만 응시 목록을 볼 수 있음」(`img/E36-5-deployed-anon-attempts-blocked.png`). 응시자1은 「막힘: 대회를 연 출제자만 응시 목록을 볼 수 있음」 그대로, 테스트출제자는 「응시자1 지각 5」 그대로
- 표지 점검 재실행 24개 화면(외부인 8, 응시자1 10, 테스트출제자 6): ② 줄은 대회1 출제자 화면 question-unapprove(정상) 말고 모두 없음

## 함께 한 것: 내 답안 화면 디자인(디자인 3차)
- `app/globals.css`에만 더함. 마크업·글·표지는 그대로. `my-answers`를 카드로, `my-score`를 크게, `my-answer-row`를 줄마다 상자로
- 공고 2.6.7항(정답 공개 전 my-answer-row 안에 정답·맞고 틀림에 관한 글이나 ✓ 표시를 두지 말아야 함)을 지키려고 맞고 틀림에 따른 색·기호는 넣지 않음. 견본에서 `::before`·`::after` content none 확인, 틀린 줄도 같은 모양(`img/E36-4-my-answers-design-sample.jpg`, 실제 화면과 같은 마크업 견본, DB 변경 없음)
- 배포 확인(응시자1, 대회4 내 답안): 카드(radius 12px), my-score 0, my-answer-row 5, my-choice 5, correct-choice 5(공개 뒤), ::before none(`img/E36-6-deployed-my-answers.png`)
