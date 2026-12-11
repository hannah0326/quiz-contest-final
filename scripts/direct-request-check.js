// 작성: 2026-12-12 02:22 KST
// 과제 14-5 직접 요청 시험(docs/TEST-PLAN.md 5절 R01~R13). 배포 앱을 연 브라우저 콘솔에 붙여 넣어 실행함
// - 화면 코드를 거치지 않고 Supabase REST·RPC에 공개(publishable) 키와 로그인 토큰으로 바로 요청함
// - 이 앱은 브라우저용 Supabase 클라이언트를 쓰지 않아 번들에 공개 키가 없음. 그래서 실행할 때 사용자가 공개 키를 입력 창에 붙여 넣음
// - 토큰은 로그인 쿠키에서 읽음. 키와 토큰은 화면에 찍지 않음
// - 로그인 상태(외부인 / 응시자 / 대회 주인 출제자 / 다른 출제자)를 스스로 알아내 그 역할의 시험만 보냄
// - 모든 요청은 DB가 막아야 하는 요청임. 막히지 않으면 판정이 「뚫림」으로 나옴
// 고침 2026-12-12 03:25 KST(E40, 보안 검토 6의 4·5번):
// ⚠ 경고: 막히지 않으면 데이터를 실제로 바꾸는 요청(역할·점수·답안 바꾸기, 문항 지우기·승인 취소·정답 바꾸기, 응시·대회·문항 넣기)이 들어 있음.
//   시험용 대회와 시험 계정에서만, 막힘을 이미 확인한 배포 앱에서만 실행함. 실행 전에 확인 창이 뜸
// - 뚫렸을 때도 응답 본문(정답 같은 값)은 찍지 않고 행 수·열 이름만 찍음
(async () => {
  if (!confirm('막히지 않으면 데이터를 바꾸는 요청이 들어 있습니다. 시험용 대회·시험 계정에서만 실행하세요. 계속할까요?')) return console.log('실행하지 않음');
  const REF = 'ndzijxrtunzbfhkfjatd';
  const C1 = '63a3a1e9-a1e1-4e6b-ab2d-7cf09ea57d3f'; // 시험용 대회1(시작 전)
  const C2 = '211042b2-7318-4f45-8d74-e1562fc96f0c'; // 시험용 대회2(끝남, 응시 3개)
  const Q2 = '82f72e21-bcbe-46a9-bc57-ace1da4aa0aa'; // 대회2의 승인 문항
  const ATT_P1 = 'ab47e68b-382e-4fb6-ba22-cc5407e03f25'; // 응시자1의 대회2 응시
  const ATT_P2 = 'f0bf1513-a6e8-4755-951e-02cf32ca17cc'; // 응시자2의 대회2 응시

  // 1) R13: 이 화면이 받은 브라우저 번들에서 비밀 값 검색, Supabase 주소·공개 키가 번들에 있는지도 셈
  const jsUrls = [...new Set([...document.scripts].map((s) => s.src)
    .concat(performance.getEntriesByType('resource').map((e) => e.name))
    .filter((u) => u.includes('/_next/static/') && u.endsWith('.js')))];
  const hit = { OPENROUTER: [], sb_secret: [], 'sk-or-': [], sb_publishable_: [] };
  for (const u of jsUrls) {
    const t = await (await fetch(u)).text();
    for (const w of Object.keys(hit)) if (t.includes(w)) hit[w].push(u.split('/').pop());
  }
  const base = `https://${REF}.supabase.co`;
  const key = (prompt('Supabase 공개 키(sb_publishable_로 시작)를 붙여 넣으세요') || '').trim();
  if (!key.startsWith('sb_publishable_')) return console.log('공개 키가 아니라서 멈춤(sb_publishable_로 시작해야 함)');

  // 2) 로그인 쿠키에서 토큰 읽기(@supabase/ssr: 이름 sb-<ref>-auth-token[.n], 값 base64-<base64url JSON>)
  const parts = document.cookie.split('; ').map((c) => c.split('='))
    .filter(([n]) => n.startsWith(`sb-${REF}-auth-token`))
    .sort(([a], [b]) => (Number(a.split('.').pop()) || 0) - (Number(b.split('.').pop()) || 0));
  let token = null, me = null;
  if (parts.length) {
    let raw = decodeURIComponent(parts.map(([, v]) => v).join(''));
    if (raw.startsWith('base64-')) {
      const b = raw.slice(7).replace(/-/g, '+').replace(/_/g, '/');
      raw = new TextDecoder().decode(Uint8Array.from(atob(b + '='.repeat((4 - (b.length % 4)) % 4)), (ch) => ch.charCodeAt(0)));
    }
    const s = JSON.parse(raw);
    token = s.access_token; me = s.user?.id;
  }

  const call = async (method, path, body) => {
    const headers = { apikey: key, 'Content-Type': 'application/json', Prefer: 'return=representation' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const r = await fetch(`${base}/rest/v1/${path}`, { method, headers, body: body && JSON.stringify(body) });
    const txt = await r.text();
    let data = null; try { data = JSON.parse(txt); } catch { data = txt; }
    return { status: r.status, data };
  };
  const blocked = ({ status, data }) => status === 401 || status === 403 || data?.code === '42501'
    || (typeof data?.message === 'string' && data.message.startsWith('막힘'));
  // 본문 값은 찍지 않음: 배열은 행 수와 열 이름, 오류는 코드와 문구, 그 밖은 키 이름이나 형태만
  const show = ({ status, data }) => Array.isArray(data)
    ? `${status} ${data.length}행${data[0] && typeof data[0] === 'object' ? ` 열: ${Object.keys(data[0]).join(',')}` : ''}`
    : data && typeof data === 'object' && typeof data.message === 'string' ? `${status} ${data.code ?? ''} ${data.message}`
    : data && typeof data === 'object' ? `${status} 키: ${Object.keys(data).join(',')}`
    : `${status} ${data === null || data === '' ? '본문 없음' : typeof data}`;

  const rows = [];
  const check = async (id, what, expect, method, path, body, judge) => {
    const res = await call(method, path, body);
    const ok = judge ? judge(res) : blocked(res);
    rows.push(`${id} | ${what} | 기대: ${expect} | 결과: ${show(res)} | ${ok ? '통과' : '뚫림'}`);
  };
  const blockedOrEmpty = (res) => blocked(res) || (Array.isArray(res.data) && res.data.length === 0);

  // 키·토큰이 틀리면 모든 요청이 401로 「막힘」처럼 보이므로, 성공해야 하는 요청으로 먼저 확인함
  const sanity = await call('GET', 'qz_contests?select=id&limit=1');
  if (sanity.status !== 200 || !Array.isArray(sanity.data)) return console.log(`기준 요청(대회 목록 읽기)이 실패해 멈춤: ${sanity.status}`);

  // 3) 역할 알아내기
  let role = 'anon';
  if (token) {
    const p = await call('GET', `qz_profiles?select=role&user_id=eq.${me}`);
    role = p.data?.[0]?.role ?? 'none';
  }

  if (role === 'anon') {
    await check('R09', '외부인 qz_questions select', '막힘', 'GET', 'qz_questions?select=id,correct_choice&limit=1');
    await check('R11', '외부인 qz_leaderboard(대회2)', '순위·이름·점수·시간만', 'POST', 'rpc/qz_leaderboard', { p_contest_id: C2 },
      ({ status, data }) => status === 200 && Array.isArray(data) && data.length > 0
        && data.every((r) => Object.keys(r).sort().join() === 'elapsed,name,rank,score') && !JSON.stringify(data).includes('@'));
    rows.push(`   (R11 반환 열: ${JSON.stringify(Object.keys((await call('POST', 'rpc/qz_leaderboard', { p_contest_id: C2 })).data?.[0] ?? {}))})`);
    await check('R12', '외부인 qz_contest_view(대회1)', '대회 정보만, 자료·문항·정답 없음', 'POST', 'rpc/qz_contest_view', { p_contest_id: C1 },
      ({ status, data }) => status === 200 && data?.title && !('source_text' in data) && !('questions' in data)
        && !JSON.stringify(data).includes('correct'));
    rows.push(`   (R12 반환 키: ${JSON.stringify(Object.keys((await call('POST', 'rpc/qz_contest_view', { p_contest_id: C1 })).data ?? {}))})`);
    await check('R12', '외부인 qz_contest_sources select', '막힘', 'GET', 'qz_contest_sources?select=*');
    await check('R12', '외부인 qz_profiles select', '막힘', 'GET', 'qz_profiles?select=*');
    await check('(더함)', '외부인 qz_contests insert', '막힘', 'POST', 'qz_contests',
      { setter_id: '00000000-0000-0000-0000-000000000000', title: 'x', starts_at: '2026-12-20T00:00:00Z', ends_at: '2026-12-20T01:00:00Z' });
    await check('(더함)', '외부인 qz_attempt_list(대회2)', '막힘', 'POST', 'rpc/qz_attempt_list', { p_contest_id: C2 });
  } else if (role === 'player') {
    const mine = (await call('GET', `qz_attempts?select=id&contest_id=eq.${C2}`)).data?.[0]?.id ?? ATT_P1;
    const other = mine === ATT_P2 ? ATT_P1 : ATT_P2;
    await check('R01', '자기 qz_profiles.role을 setter로 update', '막힘', 'PATCH', `qz_profiles?user_id=eq.${me}`, { role: 'setter' });
    await check('R01', 'qz_choose_role 다시 호출', '막힘', 'POST', 'rpc/qz_choose_role', { p_role: 'setter', p_display_name: 'x' });
    await check('R02', 'qz_contests 직접 insert', '막힘', 'POST', 'qz_contests',
      { setter_id: me, title: 'x', starts_at: '2026-12-20T00:00:00Z', ends_at: '2026-12-20T01:00:00Z' });
    await check('R02', 'qz_create_contest 호출', '막힘', 'POST', 'rpc/qz_create_contest',
      { p_title: 'x', p_starts_at: '2026-12-20T00:00:00Z', p_ends_at: '2026-12-20T01:00:00Z' });
    await check('R05', '응시한 대회2에 qz_start_attempt 다시', '막힘', 'POST', 'rpc/qz_start_attempt', { p_contest_id: C2 });
    await check('R05', 'qz_attempts 직접 insert', '막힘', 'POST', 'qz_attempts', { contest_id: C1, player_id: me });
    await check('R06', '제출한 응시에 qz_submit_attempt 다시', '막힘', 'POST', 'rpc/qz_submit_attempt', { p_attempt_id: mine, p_answers: {} });
    await check('R06', '자기 qz_attempts.score update', '막힘', 'PATCH', `qz_attempts?id=eq.${mine}`, { score: 5 });
    await check('R06', '자기 qz_responses update', '막힘', 'PATCH', `qz_responses?attempt_id=eq.${mine}`, { choice: 1 });
    await check('R07', 'qz_attempts에 started_at 넣어 insert', '막힘', 'POST', 'qz_attempts',
      { contest_id: C1, player_id: me, started_at: '2026-12-15T00:00:00Z' });
    await check('R08', '남의 응시에 qz_record_leave', '막힘', 'POST', 'rpc/qz_record_leave', { p_attempt_id: other });
    await check('R08', '남의 leave_count 직접 update', '막힘', 'PATCH', `qz_attempts?id=eq.${other}`, { leave_count: 0 });
    await check('R09', '응시자 qz_questions select', '0행 또는 막힘', 'GET', 'qz_questions?select=id,correct_choice', null, blockedOrEmpty);
    await check('R10', '남의 attempt_id로 qz_get_attempt', '막힘', 'POST', 'rpc/qz_get_attempt', { p_attempt_id: other });
    await check('R10', '남의 qz_responses select', '0행 또는 막힘', 'GET', `qz_responses?select=*&attempt_id=eq.${other}`, null, blockedOrEmpty);
  } else if (role === 'setter') {
    const owner = (await call('GET', `qz_contests?select=setter_id,title,starts_at,ends_at&id=eq.${C2}`)).data?.[0];
    if (owner?.setter_id === me) {
      await check('R04', '시작한 대회2에 qz_update_contest(같은 값)', '막힘', 'POST', 'rpc/qz_update_contest',
        { p_id: C2, p_title: owner.title, p_starts_at: owner.starts_at, p_ends_at: owner.ends_at });
      await check('R04', '시작한 대회2 문항 qz_approve_question', '막힘', 'POST', 'rpc/qz_approve_question', { p_id: Q2 });
      await check('R04', '시작한 대회2 문항 qz_unapprove_question', '막힘', 'POST', 'rpc/qz_unapprove_question', { p_id: Q2 });
      await check('R04', '시작한 대회2 문항 qz_delete_question', '막힘', 'POST', 'rpc/qz_delete_question', { p_id: Q2 });
      await check('R04', '문항 correct_choice 직접 update', '막힘', 'PATCH', `qz_questions?id=eq.${Q2}`, { correct_choice: 2 });
    } else {
      await check('R03', '남의 대회1에 qz_save_question', '막힘', 'POST', 'rpc/qz_save_question',
        { p_contest_id: C1, p_body: 'x', p_choices: ['가', '나', '다', '라'], p_correct: 1, p_criterion: null,
          p_evidence: 'x', p_evidence_source: 'x', p_origin: 'manual' });
      await check('R03', '남의 대회1에 qz_questions 직접 insert', '막힘', 'POST', 'qz_questions',
        { contest_id: C1, body: 'x', choices: ['가', '나', '다', '라'], correct_choice: 1 });
      await check('R03', '남의 대회1 문항·자료 select', '0행 또는 막힘', 'GET', `qz_questions?select=id&contest_id=eq.${C1}`, null, blockedOrEmpty);
      await check('(더함)', '남의 대회2 qz_attempt_list', '막힘', 'POST', 'rpc/qz_attempt_list', { p_contest_id: C2 });
    }
  }

  const head = [`직접 요청 시험(과제 14-5) ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })} KST`,
    `페이지: ${location.href} | 역할: ${role === 'anon' ? '외부인' : role} | 공개 키 종류: ${key.slice(0, 15)}… | 토큰: ${token ? '있음(찍지 않음)' : '없음'}`,
    `R13 번들 ${jsUrls.length}개 검색: OPENROUTER ${hit.OPENROUTER.length}건, sb_secret ${hit.sb_secret.length}건, sk-or- ${hit['sk-or-'].length}건`
      + ` → ${hit.OPENROUTER.length + hit.sb_secret.length + hit['sk-or-'].length === 0 ? '통과' : '뚫림 ' + JSON.stringify(hit)}`
      + ` (참고: 공개 키도 번들에 ${hit.sb_publishable_.length}건)`];
  const text = head.concat(rows).join('\n');
  console.log(text);
  return text;
})();
