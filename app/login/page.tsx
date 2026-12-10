// 작성: 2026-12-10 15:55 KST
// 로그인 화면. 이미 로그인했으면 첫 화면으로 보냄
// 쿠키와 주소 값을 읽는 부분은 Suspense 안에 둠(cacheComponents 규칙)
// 고침 2026-12-11 KST: 주소의 글 대신 ?error=코드만 받아 정해 둔 문구로 바꿈(보안 리뷰 2 지적 2번)
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/app/_components/login-form';
import { getMe } from '@/lib/supabase/server';
import { loginErrorMessage } from '@/lib/login-error';

async function LoginArea({ searchParams }: { searchParams: PageProps<'/login'>['searchParams'] }) {
  if (await getMe()) redirect('/');

  const { error } = await searchParams;
  return <LoginForm initialResult={loginErrorMessage(error)} />;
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
