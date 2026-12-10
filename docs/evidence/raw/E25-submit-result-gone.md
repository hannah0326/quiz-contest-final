<!-- 작성: 2026-12-11 02:45 KST -->
# E25 제출 뒤 result 글이 사라짐(과제 13, 클로드 오류)

- 발견: 2026-12-11 02:45 KST, 앱 안 브라우저에서 응시자1로 시험용 대회2 응시를 제출하며 확인(클로드가 조작)
- 고치기 전 커밋: 07b574f(코드), 8f92e4a(기록), 태그 QUIZ_13_01. 브라우저 재현은 커밋 직전 같은 코드로 함
- 공고 2.6.6항: `submit-answers`를 누르면 `result`에 「제출」 또는 「지각」으로 시작하는 글을 보여야 함

## 재현
1. `/contests/211042b2-…/attempt`에서 5문항을 고르고 「답안 제출」(submit-answers)을 누름
2. 3초 뒤 화면 조사(javascript_tool) 원문:

```
{
  "link": true
}
```

- `result`(undefined라 출력에서 빠짐)와 `submit-answers`(없음) 모두 화면에 없음. 화면 글은 「이미 제출한 응시임. 내 답안 보기」뿐(캡처 `img/E25-1-submit-result-gone.jpg`)
3. DB에는 바르게 기록됨(execute_sql 원문):

```
[{"display_name":"응시자1","score":4,"is_late":false,"leave_count":2,"took":"00:00:33.182357","responses":5}]
```

## 원인(추정, 고칠 때 확인)
- `app/actions/attempts.ts`의 `submitAttempt`가 `refresh()`를 부름 → 서버가 응시 화면을 다시 그리며 제출된 응시라 `AttemptForm` 대신 「이미 제출한 응시임」을 보냄 → 클라이언트 상태(result)를 가진 칸이 통째로 사라짐
- 대회 화면 갱신용으로 넣었으나 응시 화면에서는 필요 없음(대회 화면은 들어갈 때마다 새로 읽음)

## 고치기 전 상태 확인(공고 3.3절 나, 2026-12-11 02:49 KST, 한 출력)

```
8f92e4a docs: 과제 13 공고 대조·결정, 화면 시험 기록과 제출 결과 오류 증거(E25·E26)
QUIZ_13_01
--- submitAttempt 안 refresh 호출
6:import { refresh } from 'next/cache';
29:  refresh();
--- 응시 화면이 제출된 응시에 보이는 것
10:type MyAttempt = { attempt_id: string; submitted_at: string | null };
25:  if (mine.submitted_at) {
28:        이미 제출한 응시임.{' '}
```

## 원인 확인(Context7, Next.js 16 문서 server-actions.mdx)
- 서버 액션이 `refresh()`를 부르면 Next가 그 요청 안에서 **지금 화면(경로)을 서버에서 다시 그려** 돌려줌. 아래 넷 중 하나도 하지 않으면 「액션의 반환값만 오고 지금 경로는 다시 그리지 않음」
  - 다시 그리는 경우: `updateTag`·`revalidatePath`, `refresh`, `cookies()`로 쿠키를 바꿈, `redirect`
- 응시 화면(`attempt/page.tsx` 25행)은 제출된 응시면 `AttemptForm` 대신 「이미 제출한 응시임」을 그림 → `refresh()`로 다시 그려지며 result를 가진 `AttemptForm`이 사라짐. 추정이 문서로 맞음
- 함께 본 위험: 쿠키를 바꿔도 다시 그려짐. 로그인 토큰이 액션 도중 새로 고쳐져 쿠키가 바뀌면 `refresh()`를 빼도 같은 일이 생길 수 있음(드묾, proxy가 먼저 토큰을 새로 고침)

## 고침(2026-12-11 02:50 KST)
- `app/actions/attempts.ts`: `submitAttempt`에서 `refresh()`와 그 import를 뺌(응시 화면은 다시 그리지 않음, 대회 화면은 들어갈 때마다 새로 읽으므로 필요 없음)
- 겹 방어: 쿠키 갱신 등으로 화면이 다시 그려져도 result가 남도록, 응시 화면의 「이미 낸 응시」 쪽에도 `result`를 둠(`submittedNotice(is_late)`: 「제출: …」 또는 「지각: …」)
- 시험 먼저: `tests/unit/attempt-actions.test.ts`(서버 액션, next/cache·Supabase만 가짜) 2개, `tests/unit/attempt.test.ts`에 `submittedNotice` 1개

### RED(고치기 전, 원문)
```
     × 제시간 제출이면 「제출」로 시작하고 화면을 다시 그리지 않음(refresh 안 부름) 5ms
     × 지각이면 「지각」으로 시작하고 화면을 다시 그리지 않음 0ms
     × 제시간이면 「제출」, 지각이면 「지각」으로 시작 2ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
AssertionError: expected "vi.fn()" to not be called at all, but actually been called 1 times
AssertionError: expected "vi.fn()" to not be called at all, but actually been called 1 times
TypeError: submittedNotice is not a function
      Tests  3 failed | 8 passed (11)
```

### GREEN(고친 뒤, 원문)
```
      Tests  11 passed (11)
```
- 전체: vitest 53/53, tsc 0, eslint 0, `next build` 성공

## 고친 뒤 화면 확인(2026-12-11 03:06 KST, 앱 안 브라우저, 클로드 조작)
- 지각 쪽: E27(응시자2) — 제출 뒤 `["지각: 제한 시간(5분)이 지나 지각 제출로 기록됨(0점, 순위표에 나오지 않음)"]`, 응시 칸 남음
- 제출 쪽(응시자3, 5문항 모두 정답으로 고름) 제출 3초 뒤 원문:
```
{"questionsStill":5,"results":["제출: 답안을 냈음. 내 점수 5점"],"submitDisabled":true}
```
  - 고치기 전(`{"link": true}`, result 없음)과 달리 result가 「제출」로 시작하고 응시 칸이 남음(캡처 `img/E25-2-after-fix-submitted.jpg`, 화면 위쪽이라 result는 아래로 스크롤해야 보임)
- 순위표: `["1 | 응시자3 | 5 | 9", "2 | 응시자1 | 4 | 33"]`(점수 높은 순, 숫자만, 지각한 응시자2 없음)
- DB: 응시자3 score 5, is_late false, leave_count 1, 9.5초
  - leave_count 1: 응시 중 사용자가 브라우저 칸을 두 번 누른 기록이 있음(창 포커스가 브라우저 칸 밖에 있다가 들어오며 blur가 생긴 것으로 보임, 1번만 셈). 앱 동작은 규칙대로

## 커밋
- 가(고치기 전 코드): 07b574f, 기록 8f92e4a, 태그 QUIZ_13_01
- 다(고친 코드): bd0515a
