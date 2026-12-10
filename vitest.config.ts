// 작성: 2026-12-09 04:16 KST
// Vitest 설정: 순수 함수 단위 시험(tests/unit)만 돌림
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./', import.meta.url)),
      // 서버 전용 표시는 시험에서 빈 모듈로(2026-12-11, 과제 12)
      'server-only': fileURLToPath(new URL('./tests/server-only-stub.ts', import.meta.url)),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
