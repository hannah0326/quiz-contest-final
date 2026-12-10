// 작성: 2026-12-10 16:49 KST
// 대회 시각 표시와 상태 시험(과제 10). 화면은 한국 시각으로 보여 주고, 상태는 시작·종료 시각과 지금을 비교함
import { describe, expect, it } from 'vitest';
import { contestStatus, formatKst } from '@/lib/kst';

describe('formatKst', () => {
  it('UTC 시각을 한국 시각 「YYYY-MM-DD HH:mm」으로 보여 줌', () => {
    expect(formatKst('2026-12-15T00:00:00.000Z')).toBe('2026-12-15 09:00');
  });

  it('DB가 주는 +00:00 형식도 같게 읽음', () => {
    expect(formatKst('2026-12-14T15:30:00+00:00')).toBe('2026-12-15 00:30');
  });

  it('서버 시간대와 상관없이 한국 시각(날짜가 바뀌는 경우)', () => {
    expect(formatKst('2026-12-31T16:05:00Z')).toBe('2027-01-01 01:05');
  });
});

describe('contestStatus', () => {
  const starts = '2026-12-15T00:00:00Z';
  const ends = '2026-12-15T01:00:00Z';

  it('시작 전', () => {
    expect(contestStatus(starts, ends, Date.parse('2026-12-14T23:59:59Z'))).toBe('시작 전');
  });

  it('시작 시각과 같으면 진행 중', () => {
    expect(contestStatus(starts, ends, Date.parse(starts))).toBe('진행 중');
  });

  it('종료 시각과 같으면 끝남', () => {
    expect(contestStatus(starts, ends, Date.parse(ends))).toBe('끝남');
  });
});
