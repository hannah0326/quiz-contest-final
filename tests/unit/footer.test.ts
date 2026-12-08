// 작성: 2026-12-09 04:16 KST
// 화면 아래쪽 커밋 번호 표시(공고 2.6.9항 build-sha) 시험
import { describe, expect, it } from 'vitest';
import { shortSha } from '@/lib/footer';

describe('shortSha', () => {
  it('커밋 번호의 앞 7자리를 돌려줌', () => {
    expect(shortSha('0123456789abcdef')).toBe('0123456');
  });

  it('값이 없으면 local을 돌려줌', () => {
    expect(shortSha(undefined)).toBe('local');
  });

  it('빈 문자열이면 local을 돌려줌', () => {
    expect(shortSha('')).toBe('local');
  });
});
