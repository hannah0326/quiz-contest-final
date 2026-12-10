// 작성: 2026-12-09 04:18 KST
// 첫 화면. 로그인 칸(과제 9). 대회 목록은 과제 10에서 채움
// 쿠키를 읽는 부분은 Suspense 안에 둠(cacheComponents 규칙, 2026-12-10 고침)
import { Suspense } from 'react';
import { LoginForm } from '@/app/_components/login-form';
import { LogoutButton } from '@/app/_components/logout-button';
import { getMe } from '@/lib/supabase/server';

const ROLE_NAME = { setter: '출제자', player: '응시자' } as const;

async function AuthArea() {
  const me = await getMe();
  if (!me) return <LoginForm />;

  return (
    <section aria-label="내 정보">
      <p>
        {me.name}({me.role ? ROLE_NAME[me.role] : '역할 없음'})로 로그인함
      </p>
      <LogoutButton />
    </section>
  );
}

export default function Home() {
  return (
    <>
      <h1>퀴즈 대회</h1>
      <Suspense fallback={<p>불러오는 중</p>}>
        <AuthArea />
      </Suspense>
    </>
  );
}
