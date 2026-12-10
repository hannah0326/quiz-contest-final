// 작성: 2026-12-11 02:30 KST
// 과제 13 응시 화면의 순수 함수: 화면 이탈 중복 거르기, 서버 시각 기준 남은 시간, 안내·결과 문구
import { describe, expect, it } from 'vitest';
import { formatRemaining, isNewLeave, leaveMessage, remainingSeconds, submitResultText, submittedNotice } from '@/lib/attempt';

describe('isNewLeave: 한 번 벗어날 때 visibilitychange와 blur가 함께 와도 1번만 셈', () => {
  it('처음 벗어나면 셈', () => {
    expect(isNewLeave(null, 10_000)).toBe(true);
  });
  it('1초 안에 온 두 번째 이벤트는 세지 않음', () => {
    expect(isNewLeave(10_000, 10_300)).toBe(false);
  });
  it('1초가 지나 다시 벗어나면 셈', () => {
    expect(isNewLeave(10_000, 11_000)).toBe(true);
  });
});

describe('remainingSeconds: 서버 시각 기준 남은 시간(초)', () => {
  const deadline = '2026-12-11T03:05:00Z';
  const serverNow = '2026-12-11T03:00:00Z';
  it('서버 현재 시각과 마감의 차이에서 화면을 연 뒤 흐른 시간을 뺌', () => {
    expect(remainingSeconds(deadline, serverNow, 0)).toBe(300);
    expect(remainingSeconds(deadline, serverNow, 61_500)).toBe(238);
  });
  it('마감이 지나면 0(음수 아님)', () => {
    expect(remainingSeconds(deadline, serverNow, 400_000)).toBe(0);
  });
});

describe('formatRemaining', () => {
  it('분:초 두 자리', () => {
    expect(formatRemaining(300)).toBe('5:00');
    expect(formatRemaining(65)).toBe('1:05');
    expect(formatRemaining(0)).toBe('0:00');
  });
});

describe('문구', () => {
  it('이탈 안내는 공고 예시와 같은 형식', () => {
    expect(leaveMessage(2)).toBe('응시 화면을 2번 벗어났습니다. 이 횟수는 출제자에게 보입니다.');
  });
  it('제출 결과는 「제출」, 지각은 「지각」으로 시작', () => {
    expect(submitResultText('제출', 4).startsWith('제출')).toBe(true);
    expect(submitResultText('제출', 4)).toContain('4점');
    expect(submitResultText('지각', 0).startsWith('지각')).toBe(true);
  });
});

// E25 고침: 화면이 다시 그려져도(쿠키 갱신 등) 제출된 응시 화면에 result가 남게 함
describe('submittedNotice: 이미 낸 응시 화면의 result 문구', () => {
  it('제시간이면 「제출」, 지각이면 「지각」으로 시작', () => {
    expect(submittedNotice(false).startsWith('제출')).toBe(true);
    expect(submittedNotice(true).startsWith('지각')).toBe(true);
  });
});
