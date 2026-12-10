// 작성: 2026-12-11 02:32 KST
// 응시 화면(과제 13). 새로 고치거나 다시 들어와도 같은 응시를 같은 순서로 이어 풂(공고 2.2절 4번, 순서는 DB에 저장됨)
// 제한 시간이 지난 뒤 다시 들어와도 문항과 선택지를 보이고 제출할 수 있게 함(12/4판 2.2절 5번, DB가 지각으로 기록)
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { submittedNotice } from '@/lib/attempt';
import { createClient, getMe } from '@/lib/supabase/server';
import { AttemptForm, type AttemptQuestion } from './AttemptForm';

type MyAttempt = { attempt_id: string; submitted_at: string | null; is_late: boolean };
type AttemptView = { attempt_id: string; deadline: string; leave_count: number; questions: AttemptQuestion[] };

async function AttemptArea({ params }: { params: PageProps<'/contests/[id]/attempt'>['params'] }) {
  const { id } = await params;
  const me = await getMe();
  if (!me) redirect('/login');

  const supabase = await createClient();
  const { data } = await supabase.rpc('qz_my_attempt', { p_contest_id: id });
  const mine = ((data ?? []) as MyAttempt[])[0];
  const back = <Link href={`/contests/${id}`}>대회 화면으로</Link>;
  if (!mine) {
    return <p data-testid="result">막힘: 이 대회에 시작한 응시가 없음. {back}</p>;
  }
  if (mine.submitted_at) {
    return (
      <>
        {/* 제출 직후 화면이 다시 그려져도 result가 「제출」·「지각」으로 남게 함(E25 고침) */}
        <p data-testid="result" role="status">
          {submittedNotice(mine.is_late)}
        </p>
        <p>
          <Link data-testid="my-answers-link" href={`/contests/${id}/my`}>
            내 답안 보기
          </Link>
        </p>
      </>
    );
  }

  const { data: view, error } = await supabase.rpc('qz_get_attempt', { p_attempt_id: mine.attempt_id });
  if (error || !view) {
    return <p data-testid="result">{error?.message.startsWith('막힘') ? error.message : '실패: 응시를 읽지 못함'}</p>;
  }
  const a = view as AttemptView;
  // 남은 시간을 서버 시각으로 맞추려고 서버의 지금 시각을 함께 넘김(createClient의 io() 뒤라 요청마다 계산)
  // eslint-disable-next-line react-hooks/purity
  const serverNow = new Date(Date.now()).toISOString();
  return (
    <AttemptForm
      contestId={id}
      attemptId={a.attempt_id}
      deadline={a.deadline}
      serverNow={serverNow}
      leaveCount={a.leave_count}
      questions={a.questions}
    />
  );
}

export default function AttemptPage({ params }: PageProps<'/contests/[id]/attempt'>) {
  return (
    <main>
      <Suspense fallback={<p>불러오는 중</p>}>
        <AttemptArea params={params} />
      </Suspense>
    </main>
  );
}
