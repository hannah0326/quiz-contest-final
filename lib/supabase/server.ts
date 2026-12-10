// 작성: 2026-12-10 15:52 KST
// 서버(서버 컴포넌트, 서버 액션, 라우트 핸들러)에서 쓰는 Supabase 연결과 로그인한 사람 정보
// 공개(publishable) 키만 씀. 권한 판단은 DB의 RLS와 함수가 함
import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { io } from 'next/cache';
import { cookies } from 'next/headers';

export async function createClient() {
  // Supabase는 로그인 세션의 만료를 Date.now()로 확인함. partialPrefetching에서는 cookies()가
  // 미리 그리기 중에도 값을 돌려주므로, 그 뒤의 시각 읽기를 요청 때로 미루게 io()를 먼저 부름
  // (Next.js 공식 문서 io.md 「Synchronous IO after request data」, 2026-12-10 고침, 증거 E14)
  await io();
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // 서버 컴포넌트에서는 쿠키를 쓸 수 없음. 세션 새로 고침은 proxy.ts가 맡음
          }
        },
      },
    },
  );
}

export type Me = { id: string; role: 'setter' | 'player' | null; name: string | null };

// 로그인하지 않았으면 null. 역할을 아직 고르지 않았으면 role과 name이 null
export async function getMe(): Promise<Me | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;

  // RLS로 자기 프로필만 읽힘
  const { data: profile } = await supabase
    .from('qz_profiles')
    .select('role, display_name')
    .eq('user_id', id)
    .maybeSingle();

  return {
    id,
    role: (profile?.role as Me['role']) ?? null,
    name: profile?.display_name ?? null,
  };
}
