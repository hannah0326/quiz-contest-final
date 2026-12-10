// 작성: 2026-12-10 15:55 KST
// 깃허브 인증 뒤 돌아오는 곳: 받은 code를 세션으로 바꾸고 첫 화면으로 보냄
// 역할이 없으면 proxy.ts가 /onboarding으로 보냄
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/`);
  }

  return NextResponse.redirect(`${origin}/login?result=${encodeURIComponent('실패: 깃허브 로그인을 마치지 못함')}`);
}
