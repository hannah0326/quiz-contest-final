-- 작성: 2026-12-12 00:39 KST
-- 과제 14 접근 설정 바꾸기(공고 3.3절 4번, E32): 외부인(anon)의 qz_contests 읽기를 첫 화면에 필요한 4개 열로 줄임
--   전: anon은 표 전체 SELECT(setter_id 출제자 계정 id, created_at까지 읽음)
--   후: anon은 (id, title, starts_at, ends_at)만 읽음. 첫 화면 app/page.tsx 37~39행이 이 4개만 씀
--   출제자 이름·대회 화면·순위표는 SECURITY DEFINER 함수(qz_contest_view, qz_leaderboard)로 받으므로 영향 없음
--   로그인한 사용자(authenticated)와 RLS 정책 qz_contests_read_all은 그대로
revoke select on table public.qz_contests from anon;
grant select (id, title, starts_at, ends_at) on table public.qz_contests to anon;
