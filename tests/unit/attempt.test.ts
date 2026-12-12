// 작성: 2026-12-11 02:30 KST
// 과제 13 응시 화면의 순수 함수: 화면 이탈 중복 거르기, 서버 시각 기준 남은 시간, 안내·결과 문구
import { describe, expect, it } from 'vitest';
import {
  attemptListBlockText,
  leaveOnReturn,
  estimateServerNow,
  formatRemaining,
  isAlreadySubmitted,
  isNewLeave,
  isPastDeadline,
  leaveMessage,
  remainingMs,
  rpcErrorText,
  leaderboardBlockText,
  runAction,
  submitResultText,
  submittedNotice,
} from '@/lib/attempt';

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

// 고침 2026-12-11 03:40 KST(QA 리뷰 Q5·Q6, 보안 리뷰 S1): 남은 시간은 ms로 계산, 화면은 올림 초, 지각 안내는 마감이 지난 뒤에만
describe('remainingMs: DB 시각 기준 남은 시간(ms)', () => {
  const deadline = '2026-12-11T03:05:00Z';
  it('마감 시각에서 지금 서버 시각을 뺌', () => {
    expect(remainingMs(deadline, Date.parse('2026-12-11T03:00:00Z'))).toBe(300_000);
    expect(remainingMs(deadline, Date.parse('2026-12-11T03:05:01Z'))).toBe(-1000);
  });
});

describe('estimateServerNow: 서버 시각을 받아 온 왕복 시간의 반을 더해 지금 서버 시각을 추정', () => {
  it('요청 0ms, 응답 200ms, 지금 1200ms면 서버 시각 + 100 + 1000', () => {
    expect(estimateServerNow(50_000, 0, 200, 1200)).toBe(51_100);
  });
});

describe('formatRemaining: 남은 ms를 분:초로(올림)', () => {
  it('분:초 두 자리', () => {
    expect(formatRemaining(300_000)).toBe('5:00');
    expect(formatRemaining(65_000)).toBe('1:05');
  });
  it('1초 미만이 남으면 0:01(아직 지각 아님), 지나면 0:00', () => {
    expect(formatRemaining(500)).toBe('0:01');
    expect(formatRemaining(0)).toBe('0:00');
    expect(formatRemaining(-3000)).toBe('0:00');
  });
});

describe('isPastDeadline: DB와 같은 경계(now() > 마감)', () => {
  it('남은 ms가 0보다 작을 때만 지각', () => {
    expect(isPastDeadline(500)).toBe(false);
    expect(isPastDeadline(0)).toBe(false);
    expect(isPastDeadline(-1)).toBe(true);
  });
});

describe('rpcErrorText: DB 오류를 result 문구로(Q1)', () => {
  it('「막힘」으로 시작하는 DB 메시지는 그대로', () => {
    expect(rpcErrorText({ message: '막힘: 대회가 없음' }, '대회를 읽지 못함')).toBe('막힘: 대회가 없음');
  });
  it('그 밖의 오류는 「실패」(연결 실패 등을 「막힘」으로 속이지 않음)', () => {
    expect(rpcErrorText({ message: 'fetch failed' }, '내 응시를 읽지 못함')).toBe('실패: 내 응시를 읽지 못함');
  });
  it('주소의 대회 id 형식이 틀리면(22P02) 지정한 막힘 문구', () => {
    expect(rpcErrorText({ message: 'invalid input syntax for type uuid', code: '22P02' }, '대회를 읽지 못함', '막힘: 대회가 없음')).toBe(
      '막힘: 대회가 없음',
    );
  });
});

describe('runAction: 서버 액션이 던져도 화면에 결과를 남김(Q2·Q4)', () => {
  it('성공하면 그 값', async () => {
    expect(await runAction(async () => 3, null)).toBe(3);
  });
  it('던지면 대신할 값', async () => {
    const fallback = { ok: false, result: '실패: 서버에 연결하지 못함' };
    expect(
      await runAction(async () => {
        throw new Error('network');
      }, fallback),
    ).toBe(fallback);
  });
});

describe('isAlreadySubmitted: 다른 탭에서 이미 낸 응시(Q3)', () => {
  it('「막힘: 이미 제출한 응시임」이면 참', () => {
    expect(isAlreadySubmitted('막힘: 이미 제출한 응시임')).toBe(true);
    expect(isAlreadySubmitted('막힘: 선택지 번호는 1~4여야 함')).toBe(false);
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

// 고침 2026-12-12 KST(E36): 외부인이 응시 목록 주소를 열면 「실패」가 아니라 「막힘」(공고 2.4절·2.6.6항)
describe('attemptListBlockText', () => {
  it('로그인하지 않았으면 「막힘」으로 시작하는 문구', () => {
    expect(attemptListBlockText(null)).toBe('막힘: 로그인한 출제자만 응시 목록을 볼 수 있음');
  });
  it('로그인했으면 막지 않음(출제자인지는 DB 함수가 가림)', () => {
    expect(attemptListBlockText({ id: 'u1' })).toBeNull();
  });
});

// 추가 2026-12-12 03:03 KST(E38): 새로 고침은 화면 이탈이 아님(공고 2.2절 8번 「다른 탭이나 창으로 옮겨 감」)
describe('leaveOnReturn: 응시 화면을 내렸다가 다시 열었을 때 이탈로 셀지', () => {
  it('내린 기록이 없으면(처음 열기) 세지 않음', () => {
    expect(leaveOnReturn(false, 'navigate')).toBe(false);
  });
  it('새로 고침으로 다시 열었으면 세지 않음', () => {
    expect(leaveOnReturn(true, 'reload')).toBe(false);
  });
  it('같은 탭에서 다른 주소로 갔다가 주소를 쳐서 돌아오면 셈', () => {
    expect(leaveOnReturn(true, 'navigate')).toBe(true);
  });
  it('같은 탭에서 다른 주소로 갔다가 뒤로 가기로 돌아오면 셈', () => {
    expect(leaveOnReturn(true, 'back_forward')).toBe(true);
  });
  it('어떻게 열었는지 모르면 세는 쪽으로 둠', () => {
    expect(leaveOnReturn(true, undefined)).toBe(true);
  });
});

// 2026-12-12 KST, E42 6번
describe('leaderboardBlockText: 없는 대회의 순위표 안내', () => {
  it('대회가 있으면 막지 않음', () => {
    expect(leaderboardBlockText({ id: 'x' }, null)).toBeNull();
  });
  it('없는 대회와 틀린 주소는 존재하지 않는다고 알림', () => {
    expect(leaderboardBlockText(null, null)).toBe('막힘: 존재하지 않는 대회임');
    expect(leaderboardBlockText(null, { message: 'invalid input syntax for type uuid', code: '22P02' })).toBe('막힘: 존재하지 않는 대회임');
  });
  it('읽기 실패는 없는 대회로 속이지 않고 「실패」로 보임', () => {
    expect(leaderboardBlockText(null, { message: 'fetch failed' })).toBe('실패: 순위표를 읽지 못함');
  });
});
