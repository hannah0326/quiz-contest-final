// 작성: 2026-12-11 02:31 KST
// 새 응시를 시작하는 단추(start-attempt). 막히면 DB의 「막힘: …」을 result에 보이고(공고 2.4절), 시작하면 응시 화면으로 감
'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { startAttempt } from '@/app/actions/attempts';

export function StartAttemptButton({ contestId }: { contestId: string }) {
  const router = useRouter();
  const [result, setResult] = useState('');
  const [pending, startTransition] = useTransition();
  return (
    <>
      <button
        data-testid="start-attempt"
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const r = await startAttempt(contestId);
            if (r.ok) router.push(`/contests/${contestId}/attempt`);
            else setResult(r.result);
          })
        }
      >
        응시 시작
      </button>
      {result && (
        <p data-testid="result" role="status">
          {result}
        </p>
      )}
    </>
  );
}
