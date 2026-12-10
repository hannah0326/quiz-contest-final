// 작성: 2026-12-11 02:30 KST
// 응시 화면(과제 13)의 순수 함수. 브라우저와 서버 어디서나 씀

// 한 번 벗어날 때 visibilitychange(hidden)와 blur가 함께 오므로, 직전 기록에서 1초 안이면 세지 않음
export const LEAVE_WINDOW_MS = 1000;

export function isNewLeave(lastAt: number | null, nowMs: number): boolean {
  return lastAt === null || nowMs - lastAt >= LEAVE_WINDOW_MS;
}

// 남은 시간(초): 서버가 준 마감 시각과 서버 현재 시각의 차이에서, 화면을 연 뒤 흐른 시간을 뺌(공고 2.2절 5번 서버 시각 기준)
export function remainingSeconds(deadlineIso: string, serverNowIso: string, elapsedMs: number): number {
  const ms = Date.parse(deadlineIso) - Date.parse(serverNowIso) - elapsedMs;
  return Math.max(0, Math.floor(ms / 1000));
}

export function formatRemaining(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function leaveMessage(count: number): string {
  return `응시 화면을 ${count}번 벗어났습니다. 이 횟수는 출제자에게 보입니다.`;
}

// 제출 결과(result 표지). 첫 낱말이 「제출」 또는 「지각」(공고 2.6.6항)
export function submitResultText(status: '제출' | '지각', score: number): string {
  return status === '지각'
    ? '지각: 제한 시간(5분)이 지나 지각 제출로 기록됨(0점, 순위표에 나오지 않음)'
    : `제출: 답안을 냈음. 내 점수 ${score}점`;
}

// 이미 낸 응시의 응시 화면에 보이는 result. 쿠키 갱신 등으로 화면이 다시 그려져도 「제출」·「지각」이 남게 함(E25 고침, 2026-12-11 KST)
export function submittedNotice(isLate: boolean): string {
  return isLate
    ? '지각: 이 응시는 제한 시간(5분) 뒤에 내서 지각으로 기록됨(0점)'
    : '제출: 이 응시는 답안을 냈음';
}
