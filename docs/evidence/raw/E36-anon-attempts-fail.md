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

## 다. 고침
- (고친 뒤 적음)
