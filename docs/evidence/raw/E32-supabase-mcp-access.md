<!-- 작성: 2026-12-11 04:46 KST -->
# E32 Supabase MCP로 테이블과 접근 설정 확인·바꾸기(공고 3.3절 4번)

## 1. 확인(2026-12-11 04:46 KST, `mcp__supabase__execute_sql`, 읽기만)
조회: public의 `qz_` 테이블마다 RLS 켜짐 여부, 정책(명령·역할), anon·authenticated의 테이블 권한
```
qz_attempts        rls_on true  qz_attempts_read_own(SELECT to authenticated)          authenticated:SELECT
qz_contest_sources rls_on true  qz_sources_read_setter(SELECT to authenticated)        authenticated:SELECT
qz_contests        rls_on true  qz_contests_read_all(SELECT to anon,authenticated)     anon:SELECT, authenticated:SELECT
qz_profiles        rls_on true  qz_profiles_read_own(SELECT to authenticated)          authenticated:SELECT
qz_questions       rls_on true  qz_questions_read_setter(SELECT to authenticated)      authenticated:SELECT
qz_responses       rls_on true  qz_responses_read_own(SELECT to authenticated)         authenticated:SELECT
```
- 모든 테이블 RLS 켜짐, 쓰기 권한(INSERT·UPDATE·DELETE)은 anon·authenticated 어디에도 없음(쓰기는 SECURITY DEFINER 함수로만)
- 외부인(anon)이 직접 읽을 수 있는 테이블은 `qz_contests` 하나. 그런데 **열 전체**(id, setter_id, title, starts_at, ends_at, created_at)를 읽을 수 있음
- 앱이 외부인으로 이 테이블을 읽는 곳은 첫 화면 한 곳(`app/page.tsx:37-39`, `select('id, title, starts_at, ends_at')`). 출제자 이름은 `qz_contest_view` 함수로 받음 → `setter_id`(출제자 계정 id)와 `created_at`은 외부인에게 필요 없음

## 2. 바꾸기(사용자 지시 「마이그레이션 009 적용해」, 2026-12-12 00:42 KST)
### 바꾸기 전(`execute_sql`, anon 흉내, begin…rollback)
```
anon select *          됨: 모든 열 읽음
anon select setter_id  됨
anon select 4열        됨
```
### RED: DB 시험 09(`supabase/tests/09_anon_contest_columns.sql`, 공통 데이터 + 시험)
```
not ok 1 - 외부인은 setter_id를 못 읽음   (caught: no exception / wanted: 42501)
not ok 2 - 외부인은 created_at을 못 읽음  (caught: no exception / wanted: 42501)
not ok 3 - 외부인의 select * 는 막힘     (caught: no exception / wanted: 42501)
ok 4 - 외부인은 첫 화면의 4개 열을 읽음
ok 5 - 외부인용 qz_contest_view는 그대로 됨
ok 6 - 로그인한 사용자 권한은 그대로
# Looks like you failed 3 tests of 6
```
### 적용: `mcp__supabase__apply_migration` name `009_anon_contest_columns` → `{"success":true}`
```
revoke select on table public.qz_contests from anon;
grant select (id, title, starts_at, ends_at) on table public.qz_contests to anon;
```
### GREEN: 같은 시험 09 → ok 1~6(6/6)
### 바뀐 뒤 조회(`execute_sql`)
```
table   authenticated SELECT
column  anon          SELECT  ends_at, id, starts_at, title
```
(전: table anon SELECT, table authenticated SELECT)

## 3. 다른 문제 확인
- 외부인이 부를 수 있는 함수는 `qz_contest_view`·`qz_leaderboard` 둘이고 둘 다 SECURITY DEFINER(열 권한 영향 없음)
- 배포 앱(Playwright MCP, 쿠키를 나누지 않는 별도 탭 isolatedContext anon): 첫 화면 로그아웃 상태 대회 4개·실패 문구 없음·`7a46293 1951 신한나`, 대회2 순위표 `1 응시자3 5 9`·`2 응시자1 4 33`, 대회 화면 200·제목·출제자 이름 있음·「실패」 없음
- DB 시험 01 다시 실행: 37/39. 실패 2개는 3번(외부인)·11번(응시자) 「대회 목록 수」 `have: 5 / want: 1` — 실제 DB에 시험용 대회1~4가 있어 공통 데이터 1개와 합쳐 5개. 외부인 `count(*)`가 권한 오류 없이 5를 돌려주고, 009가 바꾸지 않은 응시자(11번)도 같은 5라서 009 때문이 아님. 시험이 빈 DB를 가정한 것(과제 13에서 시험 대회를 만든 뒤부터). db-test 규칙대로 고치지 않고 사용자에게 보고함

## 4. 대화 화면 캡처(공고 3.3절 4번, 사용자가 도구 결과를 펼쳐 찍어 붙임, 2026-12-12 00:56 KST에 정리)
- 「Supabase MCP로 테이블과 그 접근 설정(RLS 정책과 테이블 권한)을 확인한 대화 화면」: `img/E32-3-claude-supabase-rls-policies.png`(1절 조회, 테이블마다 rls_on·policies·grants)
- 「클로드에게 시켜 Supabase MCP로 그 접근 설정을 바꾼 대화 화면」: `img/E32-1-claude-supabase-apply-migration.png`(apply_migration 입력 revoke·grant, 출력 success true), `img/E32-2-claude-supabase-after-grants.png`(바뀐 뒤 조회 column anon SELECT ends_at, id, starts_at, title)

## 5. DB 시험 01 고침(사용자 지시 「DB 시험 01 너말대로 수정할게」, 2026-12-12 01:00 KST)
- 3번·11번의 대회 수를 공통 데이터의 대회 C1(`where id = '…c1'`)만 세도록 바꿈. 권한 검사 뜻은 그대로(외부인·응시자가 대회를 읽을 수 있는지)
- 고치기 전 실패는 3절(커밋 45d57b4에 기록), 고친 뒤 01 다시 실행: ok 1~39(39/39)
