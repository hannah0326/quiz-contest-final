// 작성: 2026-12-11 02:32 KST
// 응시 칸(과제 13): 문항 전체를 한 화면에(12/4판 2.6.6항), 선택지는 그 문항의 attempt-question 안에 둠
// 남은 시간은 0이 되어도 칸과 제출 단추를 그대로 둠(지각 제출은 DB가 기록). 화면 이탈은 막지 않고 기록만 함(2.2절 8번)
'use client';

import Link from 'next/link';
import { toneOf } from '@/lib/ui';
import { useEffect, useRef, useState, useTransition } from 'react';
import { recordLeave, serverTime, submitAttempt } from '@/app/actions/attempts';
import {
  estimateServerNow,
  formatRemaining,
  isAlreadySubmitted,
  isPastDeadline,
  leaveMessage,
  remainingMs,
  runAction,
} from '@/lib/attempt';
import { createLeaveTracker } from '@/lib/leave';

export type AttemptQuestion = { question_id: string; body: string; choices: { choice: number; text: string }[] };

function safely<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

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
  const [remaining, setRemaining] = useState(() => remainingMs(deadline, Date.parse(serverNow)));
  // DB 시각 맞춤: serverMs는 perf(performance.now) 때의 DB 시각
  const sync = useRef<{ serverMs: number; perf: number } | null>(null);
  const tracker = useRef<ReturnType<typeof createLeaveTracker> | null>(null);
  const unmountTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // 남은 시간: DB 시각 기준(고침 2026-12-11 03:42 KST, 보안 리뷰 5 S1·QA 리뷰 1 Q5)
  // 처음에는 화면을 그릴 때 받은 DB 시각을 쓰고, 화면이 열리면 qz_server_now()를 한 번 불러 왕복 시간의 반을 더해 다시 맞춤
  useEffect(() => {
    sync.current = { serverMs: Date.parse(serverNow), perf: performance.now() };
    const tick = () => {
      const s = sync.current;
      if (s) setRemaining(remainingMs(deadline, s.serverMs + (performance.now() - s.perf)));
    };
    const sentAt = performance.now();
    runAction(() => serverTime(), null).then((iso) => {
      if (!iso) return;
      const receivedAt = performance.now();
      sync.current = { serverMs: estimateServerNow(Date.parse(iso), sentAt, receivedAt, receivedAt), perf: receivedAt };
      tick();
    });
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [deadline, serverNow]);

  // 화면 이탈(세는 규칙은 lib/leave.ts). 고침 2026-12-13 00:48 KST(E45): 앱 안 링크로 나감과 탭을 닫고 다시 엶도 셈, 새로 고침은 그대로 세지 않음(E38)
  // 내린 표시를 탭마다 다른 sessionStorage 대신 localStorage에 둬서, 새 탭에서 다시 열어도 알 수 있음
  useEffect(() => {
    const key = `qz-unloaded-${attemptId}`;
    clearTimeout(unmountTimer.current); // 개발 모드(StrictMode)에서 바로 다시 붙은 것은 나간 것이 아님
    const t = (tracker.current ??= createLeaveTracker({
      now: () => performance.now(), // 벽시계 대신(QA 리뷰 1 Q7)
      store: {
        // 저장소를 막아 둔 브라우저에서도 응시는 되게 함
        get: () => safely(() => localStorage.getItem(key) !== null, false),
        set: () => safely(() => localStorage.setItem(key, '1'), undefined),
        clear: () => safely(() => localStorage.removeItem(key), undefined),
      },
      record: () => {
        // 실패해도(네트워크 끊김) 처리되지 않은 오류로 남기지 않음(QA 리뷰 1 Q4)
        runAction(() => recordLeave(attemptId), null).then((n) => {
          if (n !== null) setLeaves(n);
        });
      },
    }));
    const onVisibility = () => (document.visibilityState === 'hidden' ? t.out() : t.back());
    const onShow = (e: PageTransitionEvent) => t.pageShow(e.persisted);
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    t.open({
      navType: nav?.type,
      loadedHere: !nav || new URL(nav.name).pathname === location.pathname,
      hidden: document.visibilityState === 'hidden',
    });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', t.out);
    window.addEventListener('focus', t.back);
    window.addEventListener('beforeunload', t.beforeUnload);
    window.addEventListener('pagehide', t.pageHide);
    window.addEventListener('pageshow', onShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', t.out);
      window.removeEventListener('focus', t.back);
      window.removeEventListener('beforeunload', t.beforeUnload);
      window.removeEventListener('pagehide', t.pageHide);
      window.removeEventListener('pageshow', onShow);
      unmountTimer.current = setTimeout(t.unmount, 0);
    };
  }, [attemptId]);

  function submit() {
    startTransition(async () => {
      // 던져도 result에 「실패」를 남김(QA 리뷰 1 Q2). 다른 탭에서 이미 냈으면 이 탭도 잠금(Q3)
      const r = await runAction(() => submitAttempt(attemptId, answers), {
        ok: false,
        result: '실패: 서버에 연결하지 못함. 다시 눌러 주세요',
      });
      setResult(r.result);
      if (r.ok || isAlreadySubmitted(r.result)) {
        tracker.current?.submitted();
        setSubmitted(true);
      }
    });
  }

  return (
    <section aria-label="응시">
      <p>
        남은 시간: {formatRemaining(remaining)}
        {isPastDeadline(remaining) && ' (제한 시간이 지남. 지금 내면 지각 제출로 기록됨)'}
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
        <p data-testid="result" role="status" data-tone={toneOf(result)}>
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
