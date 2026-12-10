// 작성: 2026-12-10 15:55 KST
// 깃허브 인증 뒤 돌아오는 곳: 받은 code를 세션으로 바꾸고 첫 화면으로 보냄
// 역할이 없으면 proxy.ts가 /onboarding으로 보냄
// 고침 2026-12-11 KST: 이동할 주소를 요청 주소 대신 siteUrl()로, 실패는 코드값으로(보안 리뷰 2 지적 1·2번)
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { siteUrl } from '@/lib/site-url';
import type { LoginErrorCode } from '@/lib/login-error';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = siteUrl();
  const code = searchParams.get('code');

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/`);
  }

  const fail: LoginErrorCode = 'github-callback';
  return NextResponse.redirect(`${origin}/login?error=${fail}`);
}
