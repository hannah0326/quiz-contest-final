// 작성: 2026-12-10 15:52 KST
// 브라우저(클라이언트 컴포넌트)에서 쓰는 Supabase 연결. 공개(publishable) 키만 둠
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
