// 작성: 2026-12-11 02:32 KST
// 응시 칸(과제 13): 문항 전체를 한 화면에(12/4판 2.6.6항), 선택지는 그 문항의 attempt-question 안에 둠
// 남은 시간은 0이 되어도 칸과 제출 단추를 그대로 둠(지각 제출은 DB가 기록). 화면 이탈은 막지 않고 기록만 함(2.2절 8번)
'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { recordLeave, submitAttempt } from '@/app/actions/attempts';
import { formatRemaining, isNewLeave, leaveMessage, remainingSeconds } from '@/lib/attempt';

export type AttemptQuestion = { question_id: string; body: string; choices: { choice: number; text: string }[] };

export function AttemptForm(props: {
  contestId: string;
  attemptId: string;
  deadline: string;
  serverNow: string;
  leaveCount: number;
  questions: AttemptQuestion[];
}) {
  const { contestId, attemptId, deadline, serverNow, questions } = props;
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [leaves, setLeaves] = useState(props.leaveCount);
  const [result, setResult] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [pending, startTransition] = useTransition();
  const [remaining, setRemaining] = useState(() => remainingSeconds(deadline, serverNow, 0));
  const openedAt = useRef<number | null>(null);
  const lastLeave = useRef<number | null>(null);
  const submittedRef = useRef(false);

  // 남은 시간: 화면을 연 때부터 흐른 시간을 서버 기준 남은 시간에서 뺌
  useEffect(() => {
    openedAt.current = performance.now();
    const timer = setInterval(() => {
      setRemaining(remainingSeconds(deadline, serverNow, performance.now() - (openedAt.current ?? 0)));
    }, 1000);
    return () => clearInterval(timer);
  }, [deadline, serverNow]);

  // 화면 이탈: 탭 숨김(visibilitychange)과 창 포커스 잃음(blur). 1초 안에 함께 오면 1번만 셈
  useEffect(() => {
    function onLeave() {
      if (submittedRef.current) return;
      const now = Date.now();
      if (!isNewLeave(lastLeave.current, now)) return;
      lastLeave.current = now;
      recordLeave(attemptId).then((n) => {
        if (n !== null) setLeaves(n);
      });
    }
    function onVisibility() {
      if (document.visibilityState === 'hidden') onLeave();
    }
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onLeave);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onLeave);
    };
  }, [attemptId]);

  function submit() {
    startTransition(async () => {
      const r = await submitAttempt(attemptId, answers);
      setResult(r.result);
      if (r.ok) {
        submittedRef.current = true;
        setSubmitted(true);
      }
    });
  }

  return (
    <section aria-label="응시">
      <p>
        남은 시간: {formatRemaining(remaining)}
        {remaining === 0 && ' (제한 시간이 지남. 지금 내면 지각 제출로 기록됨)'}
      </p>
      <p>{leaveMessage(leaves)}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {questions.map((q, i) => (
          <fieldset key={q.question_id} data-testid="attempt-question">
            <legend>
              {i + 1}. {q.body}
            </legend>
            {q.choices.map((c) => (
              <label key={c.choice} style={{ display: 'block' }}>
                <input
                  data-testid="answer-choice"
                  type="radio"
                  name={q.question_id}
                  value={c.choice}
                  checked={answers[q.question_id] === c.choice}
                  disabled={submitted}
                  onChange={() => setAnswers({ ...answers, [q.question_id]: c.choice })}
                />{' '}
                {c.text}
              </label>
            ))}
          </fieldset>
        ))}
        <button data-testid="submit-answers" type="submit" disabled={pending || submitted}>
          답안 제출
        </button>
      </form>
      {result && (
        <p data-testid="result" role="status">
          {result}
        </p>
      )}
      {submitted && (
        <p>
          <Link data-testid="my-answers-link" href={`/contests/${contestId}/my`}>
            내 답안 보기
          </Link>
        </p>
      )}
    </section>
  );
}
