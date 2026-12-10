// 작성: 2026-12-10 17:01 KST
// 출제자 칸: 자료(문항 칸보다 위), AI 초안, 문항 넣기, 초안 카드와 승인, 응시 목록 링크(공고 2.6.4·2.6.5항)
// 화면의 result 표지는 하나만 두고 마지막 결과를 보여 줌(채점 프로그램이 표지로 찾으므로)
// result는 화면 아래에 고정함. 아래쪽 카드에서 승인이 막혀도 글이 보이게(사용자가 발견, 증거 E18, 2026-12-10 고침)
// 칸은 상태로 잡아 두어 「막힘」이어도 넣은 값이 남음. 저장이 되면 문항 칸을 비움(사용자 요청, 증거 E16)
'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import {
  approveQuestion,
  deleteQuestion,
  saveQuestion,
  saveSource,
  unapproveQuestion,
  type QuestionInput,
  type QuestionResult,
} from '@/app/actions/questions';

export type SetterQuestion = {
  id: string;
  body: string;
  choices: string[];
  correct_choice: number;
  approved: boolean;
  criterion: string | null;
  evidence: string | null;
  evidence_source: string | null;
  origin: string;
};

const EMPTY_QUESTION: QuestionInput = {
  body: '',
  choices: ['', '', '', ''],
  correct: 1,
  criterion: '',
  evidence: '',
  evidenceSource: '',
};

export function SetterPanel(props: {
  contestId: string;
  started: boolean;
  sourceText: string;
  questions: SetterQuestion[];
}) {
  const { contestId, started, questions } = props;
  const [result, setResult] = useState('');
  const [pending, startTransition] = useTransition();
  const [source, setSource] = useState(props.sourceText);
  const [q, setQ] = useState<QuestionInput>(EMPTY_QUESTION);

  // 서버 액션을 부르고 result를 보여 줌. 성공했을 때만 onOk를 부름
  function run(task: () => Promise<QuestionResult>, onOk?: () => void) {
    startTransition(async () => {
      const r = await task();
      setResult(r.result);
      if (r.ok) onOk?.();
    });
  }

  function setChoice(i: number, value: string) {
    const choices = [...q.choices] as QuestionInput['choices'];
    choices[i] = value;
    setQ({ ...q, choices });
  }

  const approvedCount = questions.filter((x) => x.approved).length;

  return (
    <section aria-label="출제자 칸">
      <p>
        <Link href={`/contests/${contestId}/attempts`}>응시 목록</Link>
      </p>

      {started ? (
        <p>대회가 시작되어 자료와 문항을 바꿀 수 없음(승인 문항 {approvedCount}개)</p>
      ) : (
        <>
          <h2>자료</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(() => saveSource(contestId, source));
            }}
          >
            <textarea
              data-testid="source-text"
              aria-label="자료"
              rows={8}
              cols={80}
              value={source}
              onChange={(e) => setSource(e.target.value)}
            />
            <br />
            <button data-testid="source-save" type="submit" disabled={pending}>
              자료 저장
            </button>{' '}
            <button
              data-testid="ai-draft"
              type="button"
              disabled={pending}
              onClick={() => setResult('실패: AI 초안은 아직 연결하지 않음. 아래 문항 칸에 손으로 넣어 주세요')}
            >
              AI 초안 만들기
            </button>
          </form>

          <h2>문항 넣기</h2>
          <p>승인 문항은 5~20개여야 응시를 받을 수 있음(지금 {approvedCount}개)</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(() => saveQuestion(contestId, q), () => setQ(EMPTY_QUESTION));
            }}
          >
            <p>
              <label>
                본문 <input data-testid="question-body" size={60} value={q.body} onChange={(e) => setQ({ ...q, body: e.target.value })} />
              </label>
            </p>
            {[0, 1, 2, 3].map((i) => (
              <p key={i}>
                <label>
                  선택지 {i + 1}{' '}
                  <input data-testid={`question-choice-${i + 1}`} value={q.choices[i]} onChange={(e) => setChoice(i, e.target.value)} />
                </label>
              </p>
            ))}
            <p>
              <label>
                정답{' '}
                <select data-testid="question-correct" value={q.correct} onChange={(e) => setQ({ ...q, correct: Number(e.target.value) })}>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n}번
                    </option>
                  ))}
                </select>
              </label>
            </p>
            <p>
              <label>
                판단 기준(「가장」 같은 최상급 표현이 있으면 채움){' '}
                <input data-testid="question-criterion" size={50} value={q.criterion} onChange={(e) => setQ({ ...q, criterion: e.target.value })} />
              </label>
            </p>
            <p>
              <label>
                근거 문장(자료에 있는 문장){' '}
                <input data-testid="question-evidence" size={50} value={q.evidence} onChange={(e) => setQ({ ...q, evidence: e.target.value })} />
              </label>
            </p>
            <p>
              <label>
                근거의 출처{' '}
                <input
                  data-testid="question-evidence-source"
                  size={30}
                  value={q.evidenceSource}
                  onChange={(e) => setQ({ ...q, evidenceSource: e.target.value })}
                />
              </label>
            </p>
            <button data-testid="question-save" type="submit" disabled={pending}>
              초안 저장
            </button>
          </form>
        </>
      )}

      <h2>문항({questions.length}개)</h2>
      {questions.map((x) => (
        <article key={x.id} className="question-card">
          <p>{x.body}</p>
          <ol>
            {x.choices.map((c, i) => (
              <li key={i}>
                {c}
                {i + 1 === x.correct_choice ? ' (정답)' : ''}
              </li>
            ))}
          </ol>
          <p>
            {x.approved ? '승인됨' : '초안'}
            {x.origin === 'ai' ? ' · AI 초안' : ''}
            {x.criterion ? ` · 판단 기준: ${x.criterion}` : ''}
            <br />
            근거: {x.evidence ?? ''} (출처: {x.evidence_source ?? ''})
          </p>
          {!started &&
            (x.approved ? (
              <button data-testid="question-unapprove" type="button" disabled={pending} onClick={() => run(() => unapproveQuestion(x.id))}>
                승인 취소
              </button>
            ) : (
              <>
                <button data-testid="question-approve" type="button" disabled={pending} onClick={() => run(() => approveQuestion(x.id))}>
                  승인
                </button>{' '}
                <button type="button" disabled={pending} onClick={() => run(() => deleteQuestion(x.id))}>
                  초안 지우기
                </button>
              </>
            ))}
        </article>
      ))}

      {result && (
        <>
          {/* 고정한 글이 마지막 카드를 가리지 않게 빈자리를 둠 */}
          <div style={{ height: '4rem' }} />
          <p
            data-testid="result"
            role="status"
            style={{
              position: 'fixed',
              left: 0,
              right: 0,
              bottom: 0,
              margin: 0,
              padding: '0.75rem 1rem',
              background: result.startsWith('막힘') || result.startsWith('실패') ? '#fde8e8' : '#e8f4fd',
              borderTop: '1px solid #999',
            }}
          >
            {result}
          </p>
        </>
      )}
    </section>
  );
}
