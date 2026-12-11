// 작성: 2026-12-11 02:32 KST
// 고침 2026-12-12 03:25 KST(E40): 맨 바깥 main 태그를 div로 바꿈. app/layout.tsx가 이미 main이라 겹쳤음(보이는 main은 하나)
// 내 답안 화면(과제 13, 공고 2.6.7항). 정답 공개 시각(종료+5분) 전에는 my-answer-row 안에 정답·맞고 틀림 글을 두지 않음
// 정답은 DB 함수(qz_my_answers)가 공개 시각 뒤에만 돌려주므로 화면이 숨기는 것이 아님
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { formatKst } from '@/lib/kst';
import { createClient, getMe } from '@/lib/supabase/server';

type MyAnswers = {
  score: number;
  is_late: boolean;
  reveal_at: string;
  revealed: boolean;
  rows: { question_id: string; body: string; my_choice_text: string | null; correct_choice_text: string | null }[];
};

async function MyArea({ params }: { params: PageProps<'/contests/[id]/my'>['params'] }) {
  const { id } = await params;
  const me = await getMe();
  if (!me) redirect('/login');
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('qz_my_answers', { p_contest_id: id });
  if (error || !data) {
    return <p data-testid="result">{error?.message.startsWith('막힘') ? error.message : '실패: 내 답안을 읽지 못함'}</p>;
  }
  const m = data as MyAnswers;
  return (
    <>
      <h1>내 답안</h1>
      {/* 공개 시각 안내는 my-answer-row 밖에 둠 */}
      <p>
        {m.revealed ? '정답이 공개됨' : `정답 공개 시각: ${formatKst(m.reveal_at)}(한국 시각)`}
        {m.is_late && ' · 지각 제출이라 0점이고 순위표에 나오지 않음'}
      </p>
      <section data-testid="my-answers">
        <p>
          내 점수: <span data-testid="my-score">{m.score}</span>점
        </p>
        <ol>
          {m.rows.map((r) => (
            <li key={r.question_id} data-testid="my-answer-row">
              {r.body}
              <br />
              내 답: <span data-testid="my-choice">{r.my_choice_text ?? '고르지 않음'}</span>
              {m.revealed && r.correct_choice_text !== null && (
                <>
                  <br />
                  정답: <span data-testid="correct-choice">{r.correct_choice_text}</span>
                </>
              )}
            </li>
          ))}
        </ol>
      </section>
      <p>
        <Link data-testid="leaderboard-link" href={`/contests/${id}/leaderboard`}>
          순위표
        </Link>{' '}
        · <Link href={`/contests/${id}`}>대회 화면으로</Link>
      </p>
    </>
  );
}

export default function MyAnswersPage({ params }: PageProps<'/contests/[id]/my'>) {
  return (
    <div>
      <Suspense fallback={<p>불러오는 중</p>}>
        <MyArea params={params} />
      </Suspense>
    </div>
  );
}
