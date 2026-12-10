// 작성: 2026-12-10 16:49 KST
// 대회 개최 서버 액션. 시각 칸 값은 한국 시각으로 읽고(parseKstInput), 규칙 판단은 DB 함수 qz_create_contest가 함
'use server';

import { redirect } from 'next/navigation';
import { parseKstInput } from '@/lib/kst';
import { createClient } from '@/lib/supabase/server';

export type ContestResult = { result: string } | null;

export async function createContest(_prev: ContestResult, form: FormData): Promise<ContestResult> {
  const title = String(form.get('title') ?? '');
  const startsAt = parseKstInput(String(form.get('starts_at') ?? ''));
  const endsAt = parseKstInput(String(form.get('ends_at') ?? ''));
  if (!startsAt || !endsAt) return { result: '막힘: 시작 시각과 종료 시각을 넣어 주세요' };

  const supabase = await createClient();
  // 출제자인지, 시작이 지금 이후인지, 길이 6분~24시간인지는 DB가 「막힘: ...」으로 막음
  const { data, error } = await supabase.rpc('qz_create_contest', {
    p_title: title,
    p_starts_at: startsAt,
    p_ends_at: endsAt,
  });
  if (error) {
    return { result: error.message.startsWith('막힘') ? error.message : '실패: 대회를 저장하지 못함' };
  }

  redirect(`/contests/${data}`);
}
