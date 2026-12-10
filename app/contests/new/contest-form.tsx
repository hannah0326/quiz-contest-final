// 작성: 2026-12-10 16:49 KST
// 대회 개최 칸(공고 2.6.3항 표지). 시각은 한국 시각으로 넣음
'use client';

import { useActionState } from 'react';
import { createContest } from '@/app/actions/contests';

export function ContestForm() {
  const [state, action, pending] = useActionState(createContest, null);

  return (
    <form action={action}>
      <p>
        <label>
          대회 이름 <input data-testid="contest-title" name="title" maxLength={100} required />
        </label>
      </p>
      <p>
        <label>
          시작 시각(한국 시각) <input data-testid="contest-starts" name="starts_at" type="datetime-local" required />
        </label>
      </p>
      <p>
        <label>
          종료 시각(한국 시각) <input data-testid="contest-ends" name="ends_at" type="datetime-local" required />
        </label>
      </p>
      <p>대회 길이는 6분 이상 24시간 이하, 시작 시각은 지금 이후여야 함</p>
      <button data-testid="contest-save" type="submit" disabled={pending}>
        저장
      </button>
      {state?.result && (
        <p data-testid="result" role="status">
          {state.result}
        </p>
      )}
    </form>
  );
}
