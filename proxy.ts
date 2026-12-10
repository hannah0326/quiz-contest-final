// 작성: 2026-12-10 15:52 KST
// 요청마다 로그인 세션을 새로 고침(Supabase 공식 안내대로 쿠키와 캐시 헤더를 응답에 복사)
// 로그인했는데 역할을 아직 고르지 않았으면 /onboarding으로 보냄. 외부인은 막지 않음(대회 목록·순위표는 누구나 봄)
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// 역할이 없어도 머물 수 있는 경로
const ROLE_FREE = ['/onboarding', '/auth', '/login'];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // createServerClient와 getClaims 사이에 다른 코드를 두지 않음(공식 안내)
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  const path = request.nextUrl.pathname;
  if (userId && !ROLE_FREE.some((p) => path === p || path.startsWith(p + '/'))) {
    const { data: profile } = await supabase
      .from('qz_profiles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle();

    if (!profile) {
      const url = request.nextUrl.clone();
      url.pathname = '/onboarding';
      url.search = '';
      const redirect = NextResponse.redirect(url);
      // 새로 고친 세션 쿠키와 캐시 헤더를 옮겨 담음(공식 안내)
      response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
      for (const header of ['cache-control', 'expires', 'pragma']) {
        const value = response.headers.get(header);
        if (value) redirect.headers.set(header, value);
      }
      return redirect;
    }
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
