// 작성: 2026-12-10 15:55 KST
// 역할 선택 칸. 역할은 한 번만 고르고 바꿀 수 없음(DB 함수와 트리거가 막음)
'use client';

import { useActionState } from 'react';
import { chooseRole } from '@/app/actions/auth';
import { toneOf } from '@/lib/ui';

export function RoleForm({ suggestedName }: { suggestedName: string }) {
  const [state, action, pending] = useActionState(chooseRole, null);

  return (
    <form action={action}>
      <fieldset>
        <legend>역할(한 번 고르면 바꿀 수 없음)</legend>
        <label>
          <input type="radio" name="role" value="setter" required /> 출제자: 대회를 열고 문항을 냄
        </label>
        <br />
        <label>
          <input type="radio" name="role" value="player" /> 응시자: 대회에 응시함
        </label>
      </fieldset>
      <p>
        <label>
          이름(순위표에 보임) <input name="display_name" defaultValue={suggestedName} maxLength={40} required />
        </label>
      </p>
      <button type="submit" disabled={pending}>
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
