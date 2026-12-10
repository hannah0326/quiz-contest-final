<!-- 작성: 2026-12-11 02:45 KST -->
# E25 제출 뒤 result 글이 사라짐(과제 13, 클로드 오류)

- 발견: 2026-12-11 02:45 KST, 앱 안 브라우저에서 응시자1로 시험용 대회2 응시를 제출하며 확인(클로드가 조작)
- 커밋: d44303e 위의 커밋 안 된 과제 13 작업(고치기 전 상태는 사용자 커밋 지시 뒤 커밋 예정)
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
