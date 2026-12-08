-- 작성: 2026-12-09 06:15 KST
-- 과제 8: 내 답안, 순위표, 응시 목록, 대회 화면 조회
-- 함수 공통 규칙: security definer, search_path 고정, public·anon 실행 권한 회수(순위표만 anon에도 줌)
-- 정답 공개 시각: 대회 종료 시각 + 5분(서버 시각 기준)

-- 내 답안: 제출한 본인만. 공개 시각 전에는 정답을 넣지 않음(F25~F27)
create or replace function public.qz_my_answers(p_contest_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_a qz_attempts;
  v_reveal_at timestamptz;
  v_revealed boolean;
begin
  select * into v_a from qz_attempts where contest_id = p_contest_id and player_id = auth.uid();
  if not found then
    raise exception '막힘: 이 대회에 내 응시가 없음';
  end if;
  if v_a.submitted_at is null then
    raise exception '막힘: 제출한 뒤에만 결과를 볼 수 있음';
  end if;
  select c.ends_at + interval '5 minutes' into v_reveal_at from qz_contests c where c.id = p_contest_id;
  v_revealed := now() >= v_reveal_at;

  return jsonb_build_object(
    'score', v_a.score,
    'submitted_at', v_a.submitted_at,
    'is_late', v_a.is_late,
    'reveal_at', v_reveal_at,
    'revealed', v_revealed,
    'rows', coalesce((
      select jsonb_agg(jsonb_build_object(
               'question_id', q.id,
               'body', q.body,
               'my_choice_text', q.choices[r.choice],
               'correct_choice_text', case when v_revealed then q.choices[q.correct_choice] end)
             order by o.ord)
        from unnest(v_a.question_order) with ordinality as o(qid, ord)
        join qz_questions q on q.id = o.qid
        left join qz_responses r on r.attempt_id = v_a.id and r.question_id = q.id), '[]'::jsonb));
end;
$$;
revoke execute on function public.qz_my_answers(uuid) from public, anon;
grant execute on function public.qz_my_answers(uuid) to authenticated;

-- 순위표: 누구나. 제한 시간 안 제출만, 순위·이름·점수·걸린 시간(초, 버림)만(F28)
create or replace function public.qz_leaderboard(p_contest_id uuid)
returns table(rank bigint, name text, score int, elapsed int)
language sql
stable
security definer
set search_path = public
as $$
  select rank() over (order by t.score desc, t.elapsed asc), t.name, t.score, t.elapsed
    from (select p.display_name as name, a.score,
                 floor(extract(epoch from a.submitted_at - a.started_at))::int as elapsed
            from qz_attempts a
            join qz_profiles p on p.user_id = a.player_id
           where a.contest_id = p_contest_id
             and a.submitted_at is not null
             and not a.is_late) t
   order by 1, 2;
$$;
revoke execute on function public.qz_leaderboard(uuid) from public;
grant execute on function public.qz_leaderboard(uuid) to anon, authenticated;

-- 응시 목록: 대회를 연 출제자만. 이메일은 넣지 않음(F23)
create or replace function public.qz_attempt_list(p_contest_id uuid)
returns table(name text, started_at timestamptz, submitted_at timestamptz, is_late boolean, leave_count int)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  if not exists (select 1 from qz_contests c where c.id = p_contest_id and c.setter_id = auth.uid()) then
    raise exception '막힘: 대회를 연 출제자만 응시 목록을 볼 수 있음';
  end if;
  return query
    select p.display_name, a.started_at, a.submitted_at, a.is_late, a.leave_count
      from qz_attempts a
      join qz_profiles p on p.user_id = a.player_id
     where a.contest_id = p_contest_id
     order by a.started_at;
end;
$$;
revoke execute on function public.qz_attempt_list(uuid) from public, anon;
grant execute on function public.qz_attempt_list(uuid) to authenticated;

-- 대회 화면: 누구에게나 기본 정보. 출제자 본인에게만 자료와 정답 포함 문항 전체
create or replace function public.qz_contest_view(p_contest_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_c qz_contests;
  v jsonb;
begin
  select * into v_c from qz_contests where id = p_contest_id;
  if not found then
    raise exception '막힘: 대회가 없음';
  end if;
  v := jsonb_build_object(
    'id', v_c.id,
    'title', v_c.title,
    'starts_at', v_c.starts_at,
    'ends_at', v_c.ends_at,
    'setter_name', (select display_name from qz_profiles where user_id = v_c.setter_id),
    'is_owner', v_c.setter_id = auth.uid(),
    'approved_count', (select count(*) from qz_questions where contest_id = v_c.id and approved));
  if v_c.setter_id = auth.uid() then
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
revoke execute on function public.qz_contest_view(uuid) from public, anon;
grant execute on function public.qz_contest_view(uuid) to authenticated;
