// 작성: 2026-12-11 02:31 KST
// 응시자의 응시 시작·답안 제출·화면 이탈 기록 서버 액션(과제 13)
// 규칙(응시자만, 대회 시간, 문항 5~20개, 한 번만, 제한 시간·지각, 점수 계산)은 모두 DB 함수가 판단함(과제 7)
'use server';

import { createClient } from '@/lib/supabase/server';
import { submitResultText } from '@/lib/attempt';

export type AttemptResult = { ok: boolean; result: string };

function blocked(message: string | undefined, fallback: string): AttemptResult {
  return { ok: false, result: message?.startsWith('막힘') ? message : `실패: ${fallback}` };
}

export async function startAttempt(contestId: string): Promise<AttemptResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('qz_start_attempt', { p_contest_id: contestId });
  if (error) return blocked(error.message, '응시를 시작하지 못함');
  return { ok: true, result: '시작: 응시를 시작함' };
}

// answers: 문항 id → 섞기 전 선택지 번호(1~4). 고르지 않은 문항은 빼고 보냄
export async function submitAttempt(attemptId: string, answers: Record<string, number>): Promise<AttemptResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('qz_submit_attempt', { p_attempt_id: attemptId, p_answers: answers });
  if (error) return blocked(error.message, '답안을 내지 못함');
  const r = data as { status: '제출' | '지각'; score: number };
  // refresh()를 부르지 않음: 부르면 응시 화면이 다시 그려져 result를 가진 칸이 사라짐(E25, 고침 2026-12-11 KST)
  return { ok: true, result: submitResultText(r.status, r.score) };
}

// 바뀐 이탈 횟수를 돌려줌. 막히면(제출 뒤 등) null
export async function recordLeave(attemptId: string): Promise<number | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('qz_record_leave', { p_attempt_id: attemptId });
  return error ? null : (data as number);
}

// 응시 화면이 남은 시간을 DB 시각에 맞추려고 부름(고침 2026-12-11 03:42 KST, 보안 리뷰 5 S1·QA 리뷰 1 Q5). 실패하면 null
export async function serverTime(): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('qz_server_now');
  return error ? null : (data as string);
}
