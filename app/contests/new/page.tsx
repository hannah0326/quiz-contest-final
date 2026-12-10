// 작성: 2026-12-10 16:49 KST
// 대회 개최 화면. 출제자가 아니면 칸 대신 「막힘」을 보여 줌(DB 함수도 다시 막음)
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getMe } from '@/lib/supabase/server';
import { ContestForm } from './contest-form';

async function NewContestArea() {
  const me = await getMe();
  if (!me) redirect('/login');
  if (me.role !== 'setter') return <p data-testid="result">막힘: 출제자만 대회를 열 수 있음</p>;
  return <ContestForm />;
}

export default function NewContestPage() {
  return (
    <>
      <h1>대회 열기</h1>
      <Suspense fallback={<p>불러오는 중</p>}>
        <NewContestArea />
      </Suspense>
    </>
  );
}
