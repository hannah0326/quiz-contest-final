// 작성: 2026-12-11 00:33 KST
// 깃허브 로그인 뒤 돌아올 사이트 주소(보안 리뷰 2 지적 1번)
// 요청 헤더(origin, x-forwarded-host)는 보낸 쪽이 바꿀 수 있으므로 쓰지 않고, 서버가 정한 값만 씀
// 순서: SITE_URL(서버 환경 변수) → Vercel이 정하는 운영 주소 → 로컬 개발 주소
type SiteEnv = { SITE_URL?: string; VERCEL_PROJECT_PRODUCTION_URL?: string; [name: string]: string | undefined };

export function siteUrl(env: SiteEnv = process.env): string {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/+$/, '');
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return 'http://localhost:3000';
}
