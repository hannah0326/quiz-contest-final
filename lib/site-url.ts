// 작성: 2026-12-11 00:33 KST
// 깃허브 로그인 뒤 돌아올 사이트 주소(보안 리뷰 2 지적 1번)
// 요청 헤더(origin, x-forwarded-host)는 보낸 쪽이 바꿀 수 있으므로 쓰지 않고, 서버가 정한 값만 씀
// 순서: SITE_URL(서버 환경 변수) → Vercel이 정하는 운영 주소 → 로컬 개발 주소
// 고침 2026-12-11 KST(보안 리뷰 3, E19): SITE_URL은 주소 형식을 검사해 origin만 씀, 운영에서 값이 없으면 localhost로 보내지 않고 오류
// 미리보기 배포의 깃허브 로그인은 지원하지 않음(운영 주소로 돌아감). 운영은 Vercel에 SITE_URL을 실제 접속 주소로 넣음
type SiteEnv = { SITE_URL?: string; VERCEL_PROJECT_PRODUCTION_URL?: string; [name: string]: string | undefined };

export function siteUrl(env: SiteEnv = process.env): string {
  const raw = env.SITE_URL?.trim();
  if (raw) {
    let url: URL | undefined;
    try {
      url = new URL(raw);
    } catch {
      url = undefined;
    }
    if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:')) {
      throw new Error('SITE_URL은 https:// 로 시작하는 주소여야 함');
    }
    return url.origin;
  }
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (env.NODE_ENV === 'production') throw new Error('SITE_URL이 없음: 배포 환경 변수에 SITE_URL을 넣어야 함');
  return 'http://localhost:3000';
}
