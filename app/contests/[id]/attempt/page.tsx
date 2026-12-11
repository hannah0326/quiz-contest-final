// 작성: 2026-12-11 02:32 KST
// 고침 2026-12-12 03:25 KST(E40): 맨 바깥 main 태그를 div로 바꿈. app/layout.tsx가 이미 main이라 겹쳤음(보이는 main은 하나)
// 응시 화면(과제 13). 새로 고치거나 다시 들어와도 같은 응시를 같은 순서로 이어 풂(공고 2.2절 4번, 순서는 DB에 저장됨)
// 제한 시간이 지난 뒤 다시 들어와도 문항과 선택지를 보이고 제출할 수 있게 함(12/4판 2.2절 5번, DB가 지각으로 기록)
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { rpcErrorText, submittedNotice } from '@/lib/attempt';
import { createClient, getMe } from '@/lib/supabase/server';
import { AttemptForm, type AttemptQuestion } from './AttemptForm';

type MyAttempt = { attempt_id: string; submitted_at: string | null; is_late: boolean };
type AttemptView = {
  attempt_id: string;
  deadline: string;
  server_now: string;
  leave_count: number;
  questions: AttemptQuestion[];
};

async function AttemptArea({ params }: { params: PageProps<'/contests/[id]/attempt'>['params'] }) {
  const { id } = await params;
  const me = await getMe();
  if (!me) redirect('/login');

  const supabase = await createClient();
  const { data, error: myError } = await supabase.rpc('qz_my_attempt', { p_contest_id: id });
  const back = <Link href={`/contests/${id}`}>대회 화면으로</Link>;
  // 읽기 실패를 「응시가 없음」으로 속이지 않음(고침 2026-12-11 03:42 KST, QA 리뷰 1 Q1)
  if (myError) {
    return (
      <p data-testid="result">
        {rpcErrorText(myError, '내 응시를 읽지 못함. 새로 고쳐 주세요', '막힘: 대회가 없음')} {back}
      </p>
    );
  }
  const mine = ((data ?? []) as MyAttempt[])[0];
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
    return <p data-testid="result">{error ? rpcErrorText(error, '응시를 읽지 못함') : '실패: 응시를 읽지 못함'}</p>;
  }
  const a = view as AttemptView;
  // 남은 시간은 DB 시각(server_now) 기준(고침 2026-12-11 03:42 KST, 보안 리뷰 5 S1). 화면이 열린 뒤 AttemptForm이 다시 맞춤
  return (
    <AttemptForm
      contestId={id}
      attemptId={a.attempt_id}
      deadline={a.deadline}
      serverNow={a.server_now}
      leaveCount={a.leave_count}
      questions={a.questions}
    />
  );
}

export default function AttemptPage({ params }: PageProps<'/contests/[id]/attempt'>) {
  return (
    <div>
      <Suspense fallback={<p>불러오는 중</p>}>
        <AttemptArea params={params} />
      </Suspense>
    </div>
  );
}
