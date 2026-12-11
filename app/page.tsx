// 작성: 2026-12-09 04:18 KST
// 첫 화면. 로그인 칸(과제 9)과 대회 목록 전체(과제 10, 쪽 나누기 없음)
// 쿠키를 읽는 부분은 Suspense 안에 둠(cacheComponents 규칙, 2026-12-10 고침)
import Link from 'next/link';
import { Suspense } from 'react';
import { LoginForm } from '@/app/_components/login-form';
import { LogoutButton } from '@/app/_components/logout-button';
import { contestStatus, formatKst } from '@/lib/kst';
import { createClient, getMe } from '@/lib/supabase/server';

const ROLE_NAME = { setter: '출제자', player: '응시자' } as const;

async function AuthArea() {
  const me = await getMe();
  if (!me) return <LoginForm />;

  return (
    <section aria-label="내 정보" className="card me-card">
      <p>
        {me.name}({me.role ? ROLE_NAME[me.role] : '역할 없음'})로 로그인함
      </p>
      {me.role === 'setter' && (
        <p>
          <Link data-testid="contest-new" href="/contests/new">
            대회 열기
          </Link>
        </p>
      )}
      <LogoutButton />
    </section>
  );
}

async function ContestList() {
  // createClient 안에서 io()를 먼저 부르므로 아래 현재 시각 읽기는 요청 때 계산됨
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('qz_contests')
    .select('id, title, starts_at, ends_at')
    .order('starts_at', { ascending: false });

  if (error) return <p data-testid="result">실패: 대회 목록을 읽지 못함</p>;
  if (!data.length) return <p>아직 열린 대회가 없음</p>;

  // createClient의 io() 뒤라 요청마다 계산함. Next.js 문서(blocking-prerender-current-time.md)대로 이 줄만 규칙을 끔
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  return (
    <ul className="contest-list">
      {data.map((c) => (
        <li key={c.id} className="contest-card">
          <Link data-testid="contest-link" href={`/contests/${c.id}`}>
            {c.title}
          </Link>{' '}
          <span className="contest-meta">
            (<span className="badge" data-status={contestStatus(c.starts_at, c.ends_at, now)}>{contestStatus(c.starts_at, c.ends_at, now)}</span>,{' '}
            {formatKst(c.starts_at)} ~ {formatKst(c.ends_at)})
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <>
      <h1>퀴즈 대회</h1>
      <Suspense fallback={<p>불러오는 중</p>}>
        <AuthArea />
      </Suspense>
      <h2>대회 목록</h2>
      <Suspense fallback={<p>불러오는 중</p>}>
        <ContestList />
      </Suspense>
    </>
  );
}
