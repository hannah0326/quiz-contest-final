---
name: db-test
description: 퀴즈 대회 앱의 DB 시험(pgTAP)을 Supabase MCP로 실행할 때 사용한다. 마이그레이션을 적용한 뒤, 커밋 전, 또는 /db-test로 부를 때 supabase/tests의 시험 파일을 공통 데이터와 이어 붙여 실행하고 TAP 결과를 보고한다. 인자로 시험 번호(예: 05)나 all을 받는다.
---

<!-- 작성: 2026-12-10 14:51 KST (과제 3~8에서 손으로 반복한 DB 시험 절차를 스킬로 묶음) -->

# db-test: DB 시험 실행

## 언제 쓰나

- `supabase/migrations/`에 마이그레이션을 적용한 뒤
- 과제를 커밋하기 전, 배포하기 전
- 인자: `01`~`07` 같은 시험 번호, 또는 `all`(인자가 없으면 `all`)

## 절차

1. `supabase/tests/_fixtures.sql`과 대상 시험 파일을 읽는다
2. 실행할 SQL을 만든다
   - 시험 파일 하나: `_fixtures.sql`(주석 줄 빼고) + 시험 파일 본문을 그대로 이어 붙인다
   - 여러 파일을 한 번에(`01`~`04`처럼 서로 데이터를 건드리지 않는 것): 파일마다 `select plan(N);`, 끝의 `string_agg` 줄과 `rollback;`을 빼고, 앞에 `reset role;`을 넣은 뒤, 맨 앞에 `plan(N의 합)`, 맨 뒤에 `string_agg` 줄과 `rollback;`을 한 번만 둔다
   - `05`, `06`, `07`은 각각 따로 실행한다(서로 같은 응시자를 쓰므로)
3. `mcp__supabase__execute_sql`로 보낸다. 모두 `begin … rollback` 안이므로 DB에 남는 것이 없다
4. 결과를 읽는다
   - `not ok`가 하나라도 있거나 마지막에 `# Looks like you failed`가 있으면 실패
   - 오류로 멈추면(함수 없음, 권한 없음 등) 시험이 끝까지 돌지 않은 것이므로 통과로 보지 않는다

## 보고

| 시험 | 결과 |
|---|---|
| 파일 이름 | 통과 수 / 계획 수 |

- 실패한 줄은 TAP 원문(`not ok N - …`과 `have`/`want`)을 그대로 붙인다
- 실패를 고치지 않는다. 원인 추정과 함께 사용자에게 보고하고 지시를 기다린다

## 시험을 쓸 때 지킬 것

- 사용자 흉내: `set local role authenticated; set local request.jwt.claim.sub = '<uuid>';`
- 외부인 흉내: `set local role anon; set local request.jwt.claim.sub = '';` — `auth.uid()`는 역할이 아니라 sub를 읽으므로 sub를 꼭 비운다(과제 8에서 거짓 실패가 났던 원인)
- 없는 함수를 `$$` 밖에서 직접 부르면 실행 전체가 멈춘다. 실패를 보려면 `throws_*`나 `lives_ok` 안에 넣는다
- 시험 안의 `now()`는 트랜잭션 시작 시각이다
