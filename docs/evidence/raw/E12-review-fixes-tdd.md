<!-- 작성: 2026-12-10 15:40 KST -->
# E12 보안 리뷰 1 지적 1~4번 고침(TDD)

- 시험: `supabase/tests/07_review_fixes.sql`(13개), Supabase MCP `execute_sql`로 `_fixtures.sql`과 이어 붙여 실행
- 고치기 전 커밋: 821f563 `QUIZ_08_04`

## RED(고치기 전, 15:40 KST)

첫 실행에서 시험 설계 실수를 찾음: 막혀야 할 문장이 막히지 않으면 그 변경이 남아 뒤 시험을 오염시킴(2번 시험의 점수 99 제출이 실제로 반영되어 3·4번이 엉뚱한 까닭으로 통과, 5번이 실패). 막혀야 할 문장을 DO 블록으로 감싸 막히지 않으면 「막히지 않고 통과됨」 예외로 되돌리게 고친 뒤 다시 실행함.

```
not ok 1 - t_dup_key: 대소문자만 다른 같은 문항 키는 「막힘」   (error: duplicate key value violates unique constraint "qz_responses_pkey")
not ok 2 - t_lock_admin: 답안과 다른 점수로 제출 처리하면 막힘   (막히지 않고 통과됨)
not ok 3 - t_lock_admin: 제출 시각을 서버 시각과 다르게 넣으면 막힘   (막히지 않고 통과됨)
not ok 4 - t_lock_admin: 지각이 아닌데 지각으로 넣으면 막힘   (막히지 않고 통과됨)
ok 5 - t_lock_admin: 답안대로 센 점수와 서버 시각으로 하는 제출은 됨
not ok 6 - t_lock_admin: 처음부터 제출된 응시를 넣으면 막힘   (막히지 않고 통과됨)
not ok 7 - t_lock_admin: 시작 시각을 앞날로 넣으면 막힘   (막히지 않고 통과됨)
ok 8 - t_lock_admin: 미제출 응시를 넣는 것은 됨
not ok 9 - t_lock_admin: 미제출 응시도 지우면 막힘(지우고 다시 응시 못 함)   (막히지 않고 통과됨)
not ok 10 - t_lock_admin: 제출한 응시를 지우면 막힘   (막히지 않고 통과됨)
not ok 11 - t_choices_1d: 2차원 배열 선택지는 「막힘」   (막히지 않고 통과됨)
not ok 12 - t_choices_1d: 관리자가 직접 넣어도 check 제약이 막음   (caught: no exception, wanted: 23514)
not ok 13 - t_search_path: 모든 qz_ 함수의 search_path가 public, pg_temp   (have: qz_ 함수 29개 모두)
# Looks like you failed 11 tests of 13
```

## GREEN(고친 뒤, 15:3x KST)

`supabase/migrations/007_review_fixes.sql`을 MCP `apply_migration`으로 적용한 뒤 다시 실행함.

```
ok 1 ~ ok 13  (07_review_fixes, 13/13)
```

응시 잠금이 세졌으므로 관리자 권한으로 「이미 제출한 응시」를 바로 넣던 `06_results.sql`의 준비 단계가 막힘. 응시를 미제출로 넣고(시작 시각은 `now() - 걸린 시간`) 답안을 넣은 뒤 `submitted_at = now()`와 답안대로 센 점수로 바꾸게 고침. 시험 내용(기대값)은 그대로임.

| 시험 | 결과 |
|---|---|
| 01~04 묶어서 | 94/94 통과 |
| 05 응시·제출 | 37/37 통과 |
| 06 결과·순위(준비 단계 고침) | 27/27 통과 |
| 07 리뷰 지적 고침 | 13/13 통과 |
| `npm test`(vitest) | 8/8 통과 |
| 보안 점검기(security) | 경고는 전과 같음: 외부인 실행 2개(`qz_contest_view`, `qz_leaderboard`, 의도), 로그인 사용자 실행 18개(공개 API 함수, 의도). 새 트리거 함수와 `search_path` 경고 없음 |

## 남는 한계

- DB 소유자는 트리거를 끌 수 있음. 마감 뒤 DB를 바꾸지 않는 규칙(공고 3.2절 1번)으로 관리함
