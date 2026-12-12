// 작성: 2026-12-13 00:07 KST
// 보안 헤더 시험(E43): 모든 화면의 응답에 끼워 넣기 막기·파일 종류 추측 막기 헤더를 붙임
import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config';

describe('보안 헤더', () => {
  it('모든 주소에 헤더 3개를 붙임', async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    expect(rules).toEqual([
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ]);
  });
});
