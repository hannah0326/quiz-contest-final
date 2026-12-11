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
