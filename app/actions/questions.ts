// 작성: 2026-12-10 17:01 KST
// 출제자의 자료 저장, 문항 저장·승인·승인 취소·삭제 서버 액션
// 규칙(내 대회인지, 시작 전인지, 승인 조건 4가지)은 모두 DB 함수가 「막힘: ...」으로 판단함
'use server';

import { refresh } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

// ok: 저장·승인이 됐는지(화면이 칸을 비울지 정함), result: 화면의 result 표지에 보일 글
export type QuestionResult = { ok: boolean; result: string };

function blocked(message: string | undefined, fallback: string): QuestionResult {
  return { ok: false, result: message?.startsWith('막힘') ? message : `실패: ${fallback}` };
}

export async function saveSource(contestId: string, sourceText: string): Promise<QuestionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('qz_save_source', { p_contest_id: contestId, p_source_text: sourceText });
  if (error) return blocked(error.message, '자료를 저장하지 못함');
  refresh();
  return { ok: true, result: '저장: 자료를 저장함' };
}

export type QuestionInput = {
  body: string;
  choices: [string, string, string, string];
  correct: number;
  criterion: string;
  evidence: string;
  evidenceSource: string;
};

export async function saveQuestion(contestId: string, q: QuestionInput, origin: 'manual' | 'ai' = 'manual'): Promise<QuestionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('qz_save_question', {
    p_contest_id: contestId,
    p_body: q.body,
    p_choices: q.choices,
    p_correct: q.correct,
    p_criterion: q.criterion,
    p_evidence: q.evidence,
    p_evidence_source: q.evidenceSource,
    p_origin: origin,
  });
  if (error) return blocked(error.message, '문항을 저장하지 못함');
  refresh();
  return { ok: true, result: '저장: 문항을 초안으로 저장함. 아래 초안 카드에서 승인함' };
}

export async function approveQuestion(id: string): Promise<QuestionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('qz_approve_question', { p_id: id });
  if (error) return blocked(error.message, '승인하지 못함');
  refresh();
  return { ok: true, result: '승인: 문항을 승인함' };
}

export async function unapproveQuestion(id: string): Promise<QuestionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('qz_unapprove_question', { p_id: id });
  if (error) return blocked(error.message, '승인을 취소하지 못함');
  refresh();
  return { ok: true, result: '승인 취소: 문항을 초안으로 되돌림' };
}

export async function deleteQuestion(id: string): Promise<QuestionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('qz_delete_question', { p_id: id });
  if (error) return blocked(error.message, '문항을 지우지 못함');
  refresh();
  return { ok: true, result: '삭제: 초안을 지움' };
}
