// 작성: 2026-12-11 02:49 KST
// E25: 답안 제출 서버 액션이 지금 화면을 다시 그리게 하지 않아야 result(「제출」·「지각」)가 남음
import { beforeEach, describe, expect, it, vi } from 'vitest';

const refresh = vi.fn();
const rpc = vi.fn();
vi.mock('next/cache', () => ({ refresh: () => refresh() }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ rpc }) }));

import { submitAttempt } from '@/app/actions/attempts';

describe('submitAttempt', () => {
  beforeEach(() => {
    refresh.mockClear();
    rpc.mockReset();
  });
  it('제시간 제출이면 「제출」로 시작하고 화면을 다시 그리지 않음(refresh 안 부름)', async () => {
    rpc.mockResolvedValue({ data: { status: '제출', score: 4 }, error: null });
    const r = await submitAttempt('a1', { q1: 1 });
    expect(r.result.startsWith('제출')).toBe(true);
    expect(refresh).not.toHaveBeenCalled();
  });
  it('지각이면 「지각」으로 시작하고 화면을 다시 그리지 않음', async () => {
    rpc.mockResolvedValue({ data: { status: '지각', score: 0 }, error: null });
    const r = await submitAttempt('a1', {});
    expect(r.result.startsWith('지각')).toBe(true);
    expect(refresh).not.toHaveBeenCalled();
  });
});
