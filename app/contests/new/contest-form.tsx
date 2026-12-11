// 작성: 2026-12-10 16:49 KST
// 대회 개최 칸(공고 2.6.3항 표지). 시각은 한국 시각으로 넣음
// 칸을 상태로 잡아 두어 「막힘」이어도 넣은 값이 남음(사용자 요청, 증거 E16, 2026-12-10 과제 11에서 고침)
'use client';

import { startTransition, useActionState, useState } from 'react';
import { createContest } from '@/app/actions/contests';
import { toneOf } from '@/lib/ui';

export function ContestForm() {
  const [state, action, pending] = useActionState(createContest, null);
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');

  // form의 action 속성을 쓰면 React 19가 제출 뒤 칸을 처음 값으로 되돌리므로, onSubmit에서 직접 부름
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
    >
      <p>
        <label>
          대회 이름{' '}
          <input data-testid="contest-title" name="title" maxLength={100} required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
      </p>
      <p>
        <label>
          시작 시각(한국 시각){' '}
          <input
            data-testid="contest-starts"
            name="starts_at"
            type="datetime-local"
            required
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
        </label>
      </p>
      <p>
        <label>
          종료 시각(한국 시각){' '}
          <input
            data-testid="contest-ends"
            name="ends_at"
            type="datetime-local"
            required
            value={endsAt}
            onChange={(e) => setEndsAt(e.target.value)}
          />
        </label>
      </p>
      <p>대회 길이는 6분 이상 24시간 이하, 시작 시각은 지금 이후여야 함</p>
      <button data-testid="contest-save" type="submit" disabled={pending}>
        저장
      </button>
      {state?.result && (
        <p data-testid="result" role="status" data-tone={toneOf(state.result)}>
          {state.result}
        </p>
      )}
    </form>
  );
}
