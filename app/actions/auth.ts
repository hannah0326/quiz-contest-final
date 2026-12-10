// 작성: 2026-12-10 15:55 KST
// 로그인, 깃허브 로그인, 로그아웃, 역할 선택 서버 액션
// 서버 액션은 proxy를 거치지 않을 수도 있으므로 판단은 DB 함수(qz_choose_role)와 Supabase 인증에 맡김
// 고침 2026-12-11 KST: 돌아올 주소를 요청 헤더 대신 siteUrl()로, 실패 안내를 코드값으로(보안 리뷰 2 지적 1·2번)
'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { siteUrl } from '@/lib/site-url';
import type { LoginErrorCode } from '@/lib/login-error';

// 화면의 result 표지에 보여 줄 글. 공고 표지 규칙대로 「막힘」·「실패」로 시작함
export type ActionResult = { result: string } | null;

export async function signInWithPassword(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  if (!email || !password) return { result: '실패: 이메일과 비밀번호를 넣어 주세요' };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { result: '실패: 이메일 또는 비밀번호가 맞지 않음' };

  redirect('/');
}

export async function signInWithGithub(): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: `${siteUrl()}/auth/callback` },
  });
  const code: LoginErrorCode = 'github-start';
  if (error || !data.url) redirect(`/login?error=${code}`);

  // PKCE 확인 값은 createClient의 setAll이 쿠키로 남김
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/');
}

export async function chooseRole(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const role = String(form.get('role') ?? '');
  const name = String(form.get('display_name') ?? '');

  const supabase = await createClient();
  // 역할 값, 빈 이름, 이미 고른 역할은 DB 함수가 「막힘: ...」으로 막음
  const { error } = await supabase.rpc('qz_choose_role', { p_role: role, p_display_name: name });
  if (error) {
    return { result: error.message.startsWith('막힘') ? error.message : '실패: 역할을 저장하지 못함' };
  }

  redirect('/');
}
