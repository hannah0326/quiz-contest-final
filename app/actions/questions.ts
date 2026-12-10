// 작성: 2026-12-10 17:01 KST
// 출제자의 자료 저장, 문항 저장·승인·승인 취소·삭제 서버 액션
// 규칙(내 대회인지, 시작 전인지, 승인 조건 4가지)은 모두 DB 함수가 「막힘: ...」으로 판단함
// 고침 2026-12-11 KST(과제 12, 보안 리뷰 2 지적 5번): 문항의 origin('manual'/'ai')은 브라우저가 고를 수 없고 서버가 정함
'use server';

import { refresh } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requestDrafts } from '@/lib/ai/draft';

// 모델 이름은 서버 환경 변수로 바꿀 수 있음(키는 OPENROUTER_API_KEY, 서버에서만 읽음)
const DEFAULT_MODEL = 'openai/gpt-4o-mini';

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

type Supabase = Awaited<ReturnType<typeof createClient>>;

// 내보내지 않는 함수라 브라우저가 부를 수 없음. origin은 이 파일 안에서만 정함
async function insertQuestion(supabase: Supabase, contestId: string, q: QuestionInput, origin: 'manual' | 'ai') {
  return supabase.rpc('qz_save_question', {
    p_contest_id: contestId,
    p_body: q.body,
    p_choices: q.choices,
    p_correct: q.correct,
    p_criterion: q.criterion,
    p_evidence: q.evidence,
    p_evidence_source: q.evidenceSource,
    p_origin: origin,
  });
}

export async function saveQuestion(contestId: string, q: QuestionInput): Promise<QuestionResult> {
  const supabase = await createClient();
  const { error } = await insertQuestion(supabase, contestId, q, 'manual');
  if (error) return blocked(error.message, '문항을 저장하지 못함');
  refresh();
  return { ok: true, result: '저장: 문항을 초안으로 저장함. 아래 초안 카드에서 승인함' };
}

const MANUAL_HINT = '아래 「문항 넣기」 칸에 손으로 넣어 주세요';

// ai-draft 단추: 자료 칸의 글을 먼저 저장하고(내 대회·시작 전 확인은 DB 함수), 그 자료로 AI 초안을 만들어 초안으로 저장함
export async function aiDraft(contestId: string, sourceText: string): Promise<QuestionResult> {
  const supabase = await createClient();
  const saved = await supabase.rpc('qz_save_source', { p_contest_id: contestId, p_source_text: sourceText });
  if (saved.error) return blocked(saved.error.message, '자료를 저장하지 못함');

  let drafts;
  try {
    drafts = await requestDrafts(sourceText, {
      apiKey: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
    });
  } catch (e) {
    refresh();
    const why = e instanceof Error ? e.message : 'AI 초안을 만들지 못함';
    return { ok: false, result: `실패: ${why}. ${MANUAL_HINT}` };
  }

  let count = 0;
  for (const d of drafts) {
    const q: QuestionInput = {
      body: d.body,
      choices: d.choices,
      correct: d.correct,
      criterion: d.criterion,
      evidence: d.evidence,
      evidenceSource: d.evidence_source,
    };
    const { error } = await insertQuestion(supabase, contestId, q, 'ai');
    if (error) {
      refresh();
      return blocked(error.message, `AI 초안을 저장하지 못함(${count}개 저장됨). ${MANUAL_HINT}`);
    }
    count++;
  }
  refresh();
  return { ok: true, result: `저장: AI 초안 ${count}개를 만듦. 아래 초안 카드에서 확인하고 승인함` };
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
