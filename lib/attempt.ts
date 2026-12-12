// 작성: 2026-12-11 02:30 KST
// 응시 화면(과제 13)의 순수 함수. 브라우저와 서버 어디서나 씀

// 한 번 벗어날 때 visibilitychange(hidden)와 blur가 함께 오므로, 직전 기록에서 1초 안이면 세지 않음
export const LEAVE_WINDOW_MS = 1000;

// nowMs는 performance.now() 값을 씀(벽시계가 뒤로 가도 영향 없음, QA 리뷰 1 Q7)
export function isNewLeave(lastAt: number | null, nowMs: number): boolean {
  return lastAt === null || nowMs - lastAt >= LEAVE_WINDOW_MS;
}

// 고침 2026-12-12 03:03 KST(E38): 새로 고침·주소 이동으로 페이지를 내릴 때도 브라우저가 visibilitychange(hidden)를 보내
// 새로 고침까지 이탈로 셌음. 이제 내리는 순간에는 세지 않고, 다시 열 때 새로 고침이 아니면 1번 셈
// (공고 2.2절 8번: 다른 탭이나 창으로 옮겨 감. 같은 탭에서 다른 주소로 갔다 오는 것은 그대로 셈)
// navType은 performance의 navigation 항목 type('navigate' | 'reload' | 'back_forward'), 모르면 undefined
export function leaveOnReturn(unloaded: boolean, navType: string | undefined): boolean {
  return unloaded && navType !== 'reload';
}

// 남은 시간(ms): DB가 준 마감 시각과 지금 DB 시각의 차이(공고 2.2절 5번 서버 시각 기준)
// 고침 2026-12-11 03:41 KST(보안 리뷰 5 S1, QA 리뷰 1 Q5·Q6): Next 서버 시각 대신 DB 시각, 초 내림 대신 ms로 계산
export function remainingMs(deadlineIso: string, serverNowMs: number): number {
  return Date.parse(deadlineIso) - serverNowMs;
}

// 서버 시각을 요청한 때(sentAt)와 받은 때(receivedAt)의 왕복 시간 반을 더해, 지금(nowPerf) 서버 시각을 추정함(performance.now 기준)
export function estimateServerNow(serverMs: number, sentAt: number, receivedAt: number, nowPerf: number): number {
  return serverMs + (receivedAt - sentAt) / 2 + (nowPerf - receivedAt);
}

// DB는 now() > 마감이면 지각. 같은 경계로 남은 ms가 0보다 작을 때만 지각 안내
export function isPastDeadline(ms: number): boolean {
  return ms < 0;
}

// 남은 ms를 분:초로. 올림이라 1초 미만이 남으면 0:01(0:00은 마감이 된 뒤)
export function formatRemaining(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// DB 오류 → result 문구(QA 리뷰 1 Q1). 「막힘」은 그대로, 주소의 id 형식 오류(22P02)는 지정한 막힘, 그 밖은 「실패」
export function rpcErrorText(error: { message: string; code?: string }, fail: string, invalidId?: string): string {
  if (error.message.startsWith('막힘')) return error.message;
  if (invalidId && error.code === '22P02') return invalidId;
  return `실패: ${fail}`;
}

// 순위표 화면: 없는 대회·틀린 주소는 빈 순위표나 「실패」 대신 존재하지 않는다고 알림(고침 2026-12-12 23:55 KST, E42 6번). 막지 않으면 null
export function leaderboardBlockText(
  contest: { id: string } | null,
  error: { message: string; code?: string } | null,
): string | null {
  const missing = '막힘: 존재하지 않는 대회임';
  if (error) return rpcErrorText(error, '순위표를 읽지 못함', missing);
  return contest ? null : missing;
}

// 응시 목록 화면: 외부인은 qz_attempt_list 실행 권한이 없어 권한 오류가 나므로, 그 전에 「막힘」을 보임(고침 2026-12-12 KST, E36)
export function attemptListBlockText(me: { id: string } | null): string | null {
  return me ? null : '막힘: 로그인한 출제자만 응시 목록을 볼 수 있음';
}

// 서버 액션이 던져도(네트워크 끊김 등) 화면이 결과를 남기게 대신할 값을 돌려줌(QA 리뷰 1 Q2·Q4)
export async function runAction<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

// 다른 탭에서 이미 낸 응시면 이 탭도 잠금(QA 리뷰 1 Q3). 문구는 qz_submit_attempt의 막힘
export function isAlreadySubmitted(result: string): boolean {
  return result.startsWith('막힘: 이미 제출한 응시임');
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
