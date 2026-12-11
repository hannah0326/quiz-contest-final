// 작성: 2026-12-11 02:31 KST
// 새 응시를 시작하는 단추(start-attempt). 막히면 DB의 「막힘: …」을 result에 보이고(공고 2.4절), 시작하면 응시 화면으로 감
'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { startAttempt } from '@/app/actions/attempts';
import { runAction } from '@/lib/attempt';
import { toneOf } from '@/lib/ui';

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
            // 던져도 result에 「실패」를 남김(고침 2026-12-11 03:42 KST, QA 리뷰 1 Q2)
            const r = await runAction(() => startAttempt(contestId), {
              ok: false,
              result: '실패: 서버에 연결하지 못함. 다시 눌러 주세요',
            });
            if (r.ok) router.push(`/contests/${contestId}/attempt`);
            else setResult(r.result);
          })
        }
      >
        응시 시작
      </button>
      {result && (
        <p data-testid="result" role="status" data-tone={toneOf(result)}>
          {result}
        </p>
      )}
    </>
  );
}
