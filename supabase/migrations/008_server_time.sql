-- 작성: 2026-12-11 03:41 KST
-- 과제 13 리뷰(보안 리뷰 5 S1, QA 리뷰 1 Q5): 응시 화면의 남은 시간을 DB 시각 기준으로 셈(공고 2.2절 5번 서버 시각)
--   1) qz_get_attempt가 server_now(DB now())를 함께 돌려줌. 나머지 본문은 005와 같음
--   2) qz_server_now(): 화면이 열린 뒤 왕복 시간을 재며 DB 시각을 다시 맞추는 데 씀(로그인한 사용자만)

create or replace function public.qz_get_attempt(p_attempt_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  a qz_attempts%rowtype;
begin
  a := qz_lock_my_attempt(p_attempt_id);
  return jsonb_build_object(
    'attempt_id',   a.id,
    'started_at',   a.started_at,
    'deadline',     a.started_at + interval '5 minutes',
    'server_now',   now(),
    'submitted_at', a.submitted_at,
    'leave_count',  a.leave_count,
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'question_id', q.id,
               'body',        q.body,
               'choices', (select jsonb_agg(jsonb_build_object('choice', o.c::int, 'text', q.choices[o.c::int]) order by o.ord)
                             from jsonb_array_elements_text(a.choice_orders -> q.id::text) with ordinality as o(c, ord)))
             order by u.ord)
        from unnest(a.question_order) with ordinality as u(qid, ord)
        join qz_questions q on q.id = u.qid), '[]'::jsonb));
end;
$$;

revoke execute on function public.qz_get_attempt(uuid) from public, anon;
grant execute on function public.qz_get_attempt(uuid) to authenticated;

create or replace function public.qz_server_now()
returns timestamptz
language sql
stable
set search_path = public, pg_temp
as $$
  select now();
$$;

revoke execute on function public.qz_server_now() from public, anon;
grant execute on function public.qz_server_now() to authenticated;
