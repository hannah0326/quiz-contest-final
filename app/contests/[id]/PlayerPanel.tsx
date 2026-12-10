// 작성: 2026-12-11 02:31 KST
// 대회 화면의 응시자 칸(과제 13): 응시가 없으면 start-attempt, 푸는 중이면 「이어 풀기」 링크(표지 없음, 공고 2.6.6항),
// 제출했으면 my-answers-link. 출제자에게는 응시 단추를 두지 않음(DB도 응시자만 허용)
import Link from 'next/link';
import { rpcErrorText } from '@/lib/attempt';
import { createClient, getMe } from '@/lib/supabase/server';
import { StartAttemptButton } from './StartAttemptButton';

type MyAttempt = { attempt_id: string; submitted_at: string | null; is_late: boolean };

export async function PlayerPanel({ contestId }: { contestId: string }) {
  const me = await getMe();
  if (!me) {
    return (
      <p>
        응시하려면 <Link href="/login">로그인</Link>하세요
      </p>
    );
  }
  if (me.role !== 'player') return null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('qz_my_attempt', { p_contest_id: contestId });
  // 읽기에 실패하면 응시 단추를 숨기고 「실패」를 보임(고침 2026-12-11 03:42 KST, QA 리뷰 1 Q1)
  if (error) return <p data-testid="result">{rpcErrorText(error, '내 응시를 읽지 못함. 새로 고쳐 주세요')}</p>;
  const mine = ((data ?? []) as MyAttempt[])[0];

  if (!mine) return <StartAttemptButton contestId={contestId} />;
  if (!mine.submitted_at) {
    return (
      <p>
        응시 중임: <Link href={`/contests/${contestId}/attempt`}>이어 풀기</Link>
      </p>
    );
  }
  return (
    <p>
      {mine.is_late ? '지각 제출함' : '제출함'}:{' '}
      <Link data-testid="my-answers-link" href={`/contests/${contestId}/my`}>
        내 답안 보기
      </Link>
    </p>
  );
}
