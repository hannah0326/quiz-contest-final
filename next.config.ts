import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 보안 헤더(고침 2026-12-13 00:07 KST, E43): 다른 사이트가 이 앱을 화면 안에 끼워 넣어 잘못 누르게 하는 공격을 막고, 파일 종류 추측을 막음
  // 스크립트까지 제한하는 CSP는 Next.js가 넣는 인라인 스크립트를 막을 수 있어 쓰지 않음
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'X-Frame-Options', value: 'DENY' }, // frame-ancestors를 모르는 옛 브라우저용
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ];
  },
};

export default nextConfig;
