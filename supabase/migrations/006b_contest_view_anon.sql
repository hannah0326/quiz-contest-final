-- 작성: 2026-12-09 06:30 KST
-- 과제 8 고침: 외부인도 대회 화면을 봄(공고: 외부인은 대회 목록, 대회 화면, 순위표를 봄)
-- 006에서 qz_contest_view의 anon 실행 권한을 거둬 외부인이 42501로 막혔음
-- 외부인은 auth.uid()가 null이라 출제자 분기에 들어가지 않으므로 자료와 정답은 받지 않음
-- is_owner가 null이 되지 않도록 coalesce로 false를 줌

create or replace function public.qz_contest_view(p_contest_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_c qz_contests;
  v_owner boolean;
  v jsonb;
begin
  select * into v_c from qz_contests where id = p_contest_id;
  if not found then
    raise exception '막힘: 대회가 없음';
  end if;
  v_owner := coalesce(v_c.setter_id = auth.uid(), false);
  v := jsonb_build_object(
    'id', v_c.id,
    'title', v_c.title,
    'starts_at', v_c.starts_at,
    'ends_at', v_c.ends_at,
    'setter_name', (select display_name from qz_profiles where user_id = v_c.setter_id),
    'is_owner', v_owner,
    'approved_count', (select count(*) from qz_questions where contest_id = v_c.id and approved));
  if v_owner then
    v := v || jsonb_build_object(
      'source_text', (select source_text from qz_contest_sources where contest_id = v_c.id),
      'questions', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'id', q.id, 'body', q.body, 'choices', to_jsonb(q.choices),
                 'correct_choice', q.correct_choice, 'approved', q.approved,
                 'criterion', q.criterion, 'evidence', q.evidence,
                 'evidence_source', q.evidence_source, 'origin', q.origin)
               order by q.created_at, q.id)
          from qz_questions q where q.contest_id = v_c.id), '[]'::jsonb));
  end if;
  return v;
end;
$$;
revoke execute on function public.qz_contest_view(uuid) from public;
grant execute on function public.qz_contest_view(uuid) to anon, authenticated;
