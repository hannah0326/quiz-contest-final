// 작성: 2026-12-10 17:01 KST
// 출제자의 응시 목록: 응시마다 화면 이탈 횟수(leave-count, 공고 2.6.1·2.2절 8번)
// qz_attempt_list가 대회를 연 출제자가 아니면 「막힘」으로 막음. 외부인은 화면이 먼저 「막힘」을 보임(2026-12-12 고침)
import Link from 'next/link';
import { Suspense } from 'react';
import { formatKst } from '@/lib/kst';
import { attemptListBlockText } from '@/lib/attempt';
import { createClient, getMe } from '@/lib/supabase/server';

type AttemptRow = { name: string; started_at: string; submitted_at: string | null; is_late: boolean; leave_count: number };

async function AttemptList({ params }: { params: PageProps<'/contests/[id]/attempts'>['params'] }) {
  const { id } = await params;
  // 외부인은 함수 실행 권한이 없어 「실패」로 보였음. 먼저 「막힘」을 보임(고침 2026-12-12 KST, E36, 공고 2.4절)
  const blocked = attemptListBlockText(await getMe());
  if (blocked) return <p data-testid="result">{blocked}</p>;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('qz_attempt_list', { p_contest_id: id });
  if (error) {
    return <p data-testid="result">{error.message.startsWith('막힘') ? error.message : '실패: 응시 목록을 읽지 못함'}</p>;
  }

  const rows = (data ?? []) as AttemptRow[];
  if (!rows.length) return <p>아직 응시가 없음</p>;

  return (
    <table>
      <thead>
        <tr>
          <th>응시자</th>
          <th>시작</th>
          <th>제출</th>
          <th>상태</th>
          <th>화면 이탈 횟수</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <td>{r.name}</td>
            <td>{formatKst(r.started_at)}</td>
            <td>{r.submitted_at ? formatKst(r.submitted_at) : ''}</td>
            <td>{!r.submitted_at ? '푸는 중' : r.is_late ? '지각' : '제출'}</td>
            <td data-testid="leave-count">{r.leave_count}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function AttemptsPage({ params }: PageProps<'/contests/[id]/attempts'>) {
  return (
    <>
      <h1>응시 목록</h1>
      <Suspense fallback={<p>불러오는 중</p>}>
        <BackLink params={params} />
        <AttemptList params={params} />
      </Suspense>
    </>
  );
}

async function BackLink({ params }: { params: PageProps<'/contests/[id]/attempts'>['params'] }) {
  const { id } = await params;
  return (
    <p>
      <Link href={`/contests/${id}`}>대회 화면으로</Link>
    </p>
  );
}
