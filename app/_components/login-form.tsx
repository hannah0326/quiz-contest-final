// 작성: 2026-12-10 15:55 KST
// 로그인 칸: 채점용 이메일 로그인과 깃허브 로그인(공고 2.6.2항 표지)
'use client';

import { useActionState } from 'react';
import { signInWithGithub, signInWithPassword } from '@/app/actions/auth';
import { toneOf } from '@/lib/ui';

export function LoginForm({ initialResult }: { initialResult?: string }) {
  const [state, action, pending] = useActionState(signInWithPassword, null);
  const result = state?.result ?? initialResult;

  return (
    <section aria-label="로그인">
      <form action={action}>
        <p>
          <label>
            이메일 <input data-testid="login-email" name="email" type="email" autoComplete="username" required />
          </label>
        </p>
        <p>
          <label>
            비밀번호{' '}
            <input data-testid="login-password" name="password" type="password" autoComplete="current-password" required />
          </label>
        </p>
        <button data-testid="login-submit" type="submit" disabled={pending}>
          로그인
        </button>
      </form>
      <form action={signInWithGithub}>
        <button data-testid="login-github" type="submit">
          깃허브로 로그인
        </button>
      </form>
      {result && (
        <p data-testid="result" role="status" data-tone={toneOf(result)}>
          {result}
        </p>
      )}
    </section>
  );
}
