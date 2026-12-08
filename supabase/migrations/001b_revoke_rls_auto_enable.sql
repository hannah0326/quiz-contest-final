-- 작성: 2026-12-09 04:45 KST
-- 과제 3 보완: Supabase가 만든 public.rls_auto_enable()의 실행 권한을 외부인·로그인 사용자에게서 거둠
-- 이 함수는 "새 테이블 RLS 자동 켜기" 이벤트 트리거용 SECURITY DEFINER 함수이고,
-- 보안 점검기(advisor)가 anon·authenticated 실행 가능을 경고함
-- 이벤트 트리거는 실행 권한과 무관하게 계속 작동함(시험 01의 39번으로 확인)

revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
