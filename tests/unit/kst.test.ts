// 작성: 2026-12-09 04:24 KST
// 시각 칸 해석 시험(공고 2.6.10항: 채점 프로그램은 한국 시각을 넣음)
import { describe, expect, it } from 'vitest';
import { parseKstInput } from '@/lib/kst';

describe('parseKstInput', () => {
  it('datetime-local 값(오프셋 없음)은 한국 시각으로 읽음', () => {
    expect(parseKstInput('2026-12-15T09:00')).toBe('2026-12-15T00:00:00.000Z');
  });

  it('+09:00 오프셋이 붙은 글은 그대로 읽음', () => {
    expect(parseKstInput('2026-12-15T09:00:00+09:00')).toBe('2026-12-15T00:00:00.000Z');
  });

  it('Z(UTC)가 붙은 글은 UTC로 읽음', () => {
    expect(parseKstInput('2026-12-15T00:00:00Z')).toBe('2026-12-15T00:00:00.000Z');
  });

  it('빈 값은 null', () => {
    expect(parseKstInput('')).toBeNull();
  });

  it('시각이 아닌 글은 null', () => {
    expect(parseKstInput('내일')).toBeNull();
  });
});
