// 작성: 2026-12-10 15:55 KST
// 역할 선택 화면(처음 한 번). 로그인하지 않았으면 로그인 화면, 이미 골랐으면 첫 화면으로 보냄
// 쿠키를 읽는 부분은 Suspense 안에 둠(cacheComponents 규칙)
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { LogoutButton } from '@/app/_components/logout-button';
import { createClient, getMe } from '@/lib/supabase/server';
import { RoleForm } from './role-form';

async function RoleArea() {
  const me = await getMe();
  if (!me) redirect('/login');
  if (me.role) redirect('/');

  // 깃허브 계정이면 깃허브 이름을 미리 채워 둠(고칠 수 있음)
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const meta = (data?.claims?.user_metadata ?? {}) as Record<string, unknown>;
  const suggested = String(meta.user_name ?? meta.full_name ?? meta.name ?? '');

  return (
    <>
      <RoleForm suggestedName={suggested} />
      <LogoutButton />
    </>
  );
}

export default function OnboardingPage() {
  return (
    <>
      <h1>역할 선택</h1>
      <Suspense fallback={<p>불러오는 중</p>}>
        <RoleArea />
      </Suspense>
    </>
  );
}
