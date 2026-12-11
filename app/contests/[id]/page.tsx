// 작성: 2026-12-10 16:49 KST
// 대회 화면: 이름, 시각, 상태(과제 10). 출제자 본인에게만 출제자 칸(과제 11). 응시자 칸과 순위표 링크(과제 13)
// qz_contest_view는 외부인도 부를 수 있고, 자료·정답은 출제자 본인에게만 줌
import Link from 'next/link';
import { Suspense } from 'react';
import { rpcErrorText } from '@/lib/attempt';
import { contestStatus, formatKst } from '@/lib/kst';
import { createClient } from '@/lib/supabase/server';
import { PlayerPanel } from './PlayerPanel';
import { SetterPanel, type SetterQuestion } from './SetterPanel';

// 이 화면의 서버 액션(AI 초안) 최대 실행 시간(초). AI 시간 초과(45초)가 먼저 일어나 「실패」 글이 나가게 함
// 고침 2026-12-11 KST(AI 연동 검토 1, E21)
export const maxDuration = 60;

type ContestView = {
  title: string;
  starts_at: string;
  ends_at: string;
  setter_name: string | null;
  is_owner: boolean;
  source_text?: string | null;
  questions?: SetterQuestion[];
};

async function ContestArea({ params }: { params: PageProps<'/contests/[id]'>['params'] }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('qz_contest_view', { p_contest_id: id });
  if (error || !data) {
    // 연결 실패 등은 「실패」, 없는 대회·틀린 id는 「막힘」(고침 2026-12-11 03:42 KST, QA 리뷰 1 Q1)
    return (
      <p data-testid="result">{error ? rpcErrorText(error, '대회를 읽지 못함. 새로 고쳐 주세요', '막힘: 대회가 없음') : '막힘: 대회가 없음'}</p>
    );
  }

  const c = data as ContestView;
  // createClient의 io() 뒤라 요청마다 계산함. Next.js 문서(blocking-prerender-current-time.md)대로 이 줄만 규칙을 끔
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const status = contestStatus(c.starts_at, c.ends_at, now);
  return (
    <>
      <h1>{c.title}</h1>
      <p className="card info-card">
        상태: <span className="badge" data-status={status}>{status}</span>
        <br />
        시작: {formatKst(c.starts_at)}(한국 시각)
        <br />
        종료: {formatKst(c.ends_at)}(한국 시각)
        <br />
        출제자: {c.setter_name ?? ''}
      </p>
      <p>
        <Link data-testid="leaderboard-link" href={`/contests/${id}/leaderboard`}>
          순위표
        </Link>
      </p>
      {!c.is_owner && <PlayerPanel contestId={id} />}
      {c.is_owner && (
        <SetterPanel contestId={id} started={status !== '시작 전'} sourceText={c.source_text ?? ''} questions={c.questions ?? []} />
      )}
    </>
  );
}

export default function ContestPage({ params }: PageProps<'/contests/[id]'>) {
  return (
    <Suspense fallback={<p>불러오는 중</p>}>
      <ContestArea params={params} />
    </Suspense>
  );
}
