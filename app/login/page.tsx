// 작성: 2026-12-10 15:55 KST
// 로그인 화면. 이미 로그인했으면 첫 화면으로 보냄
// 쿠키와 주소 값을 읽는 부분은 Suspense 안에 둠(cacheComponents 규칙)
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/app/_components/login-form';
import { getMe } from '@/lib/supabase/server';

async function LoginArea({ searchParams }: { searchParams: PageProps<'/login'>['searchParams'] }) {
  if (await getMe()) redirect('/');

  const { result } = await searchParams;
  // 주소로 넘어온 글은 「실패」로 시작할 때만 보여 줌(아무 글이나 화면에 띄우지 않게)
  const initial = typeof result === 'string' && result.startsWith('실패') ? result : undefined;
  return <LoginForm initialResult={initial} />;
}

export default function LoginPage({ searchParams }: PageProps<'/login'>) {
  return (
    <>
      <h1>로그인</h1>
      <Suspense fallback={<p>불러오는 중</p>}>
        <LoginArea searchParams={searchParams} />
      </Suspense>
    </>
  );
}
