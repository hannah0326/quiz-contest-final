// 작성: 2026-12-09 04:16 KST
// Vitest 설정: 순수 함수 단위 시험(tests/unit)만 돌림
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./', import.meta.url)) },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
