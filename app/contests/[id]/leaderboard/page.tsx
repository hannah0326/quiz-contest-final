// 작성: 2026-12-11 02:32 KST
// 고침 2026-12-12 03:25 KST(E40): 맨 바깥 main 태그를 div로 바꿈. app/layout.tsx가 이미 main이라 겹쳤음(보이는 main은 하나)
// 순위표(과제 13, 공고 2.6.8항). 외부인도 봄(qz_leaderboard는 anon 허용). rank·score·elapsed 칸에는 숫자만 둠
// 지각 제출과 아직 내지 않은 응시는 DB 함수가 빼고, 같은 점수·시간은 같은 순위(rank())
import Link from 'next/link';
import { Suspense } from 'react';
import { leaderboardBlockText } from '@/lib/attempt';
import { createClient } from '@/lib/supabase/server';

type Row = { rank: number; name: string; score: number; elapsed: number };

async function Board({ params }: { params: PageProps<'/contests/[id]/leaderboard'>['params'] }) {
  const { id } = await params;
  const supabase = await createClient();
  // qz_leaderboard는 없는 대회에도 0행을 주므로 대회가 있는지 먼저 봄(고침 2026-12-12 23:55 KST, E42 6번)
  const contest = await supabase.from('qz_contests').select('id').eq('id', id).maybeSingle();
  const blocked = leaderboardBlockText(contest.data, contest.error);
  if (blocked) {
    return (
      <>
        <p data-testid="result">{blocked}</p>
        <p>
          <Link href="/">대회 목록으로</Link>
        </p>
      </>
    );
  }
  const { data, error } = await supabase.rpc('qz_leaderboard', { p_contest_id: id });
  if (error) {
    return <p data-testid="result">{error.message.startsWith('막힘') ? error.message : '실패: 순위표를 읽지 못함'}</p>;
  }
  const rows = (data ?? []) as Row[];
  return (
    <>
      <h1>순위표</h1>
      {rows.length === 0 ? (
        <p>아직 제출한 응시가 없음</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>순위</th>
              <th>이름</th>
              <th>점수</th>
              <th>걸린 시간(초)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} data-testid="leaderboard-row">
                <td data-testid="rank">{r.rank}</td>
                <td data-testid="name">{r.name}</td>
                <td data-testid="score">{r.score}</td>
                <td data-testid="elapsed">{r.elapsed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p>
        <Link href={`/contests/${id}`}>대회 화면으로</Link>
      </p>
    </>
  );
}

export default function LeaderboardPage({ params }: PageProps<'/contests/[id]/leaderboard'>) {
  return (
    <div>
      <Suspense fallback={<p>불러오는 중</p>}>
        <Board params={params} />
      </Suspense>
    </div>
  );
}
