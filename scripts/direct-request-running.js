// 작성: 2026-12-12 02:51 KST
// 과제 14-5 보충: 진행 중인 시험용 대회5에서만 확인되는 직접 요청 3가지(E38)
// - 응시자: R05 이미 응시한 대회에 qz_start_attempt 다시(대회가 끝나기 전에 실행해야 「이미 응시」 까닭이 보임), R09 공개 전 qz_my_answers 정답 칸
// - 대회 주인 출제자: R04 시작한 대회에 앞날 시각으로 qz_update_contest(입력 검사를 지나 시작 잠금까지 가는지)
// - 공개 키는 입력 창으로 받고, 키·토큰은 찍지 않음. 막히지 않으면 데이터가 바뀌는 요청(R04)이 있으니 시험용 대회5에서만 씀
// - 뚫렸을 때도 응답 본문은 찍지 않고 행 수·키 이름만 찍음
// 고침 2026-12-12 03:25 KST(E40, 보안 검토 6의 4번): 실행 전에 확인 창을 띄움
(async () => {
  if (!confirm('막히지 않으면 시험용 대회5를 바꾸는 요청(R04)이 들어 있습니다. 시험용 대회·시험 계정에서만 실행하세요. 계속할까요?')) return console.log('실행하지 않음');
  const REF = 'ndzijxrtunzbfhkfjatd';
  const C5 = '9802fc38-a429-4253-83de-c2e8e1e9706b'; // 시험용 대회5(02:50~03:00)
  const key = (prompt('Supabase 공개 키(sb_publishable_로 시작)를 붙여 넣으세요') || '').trim();
  if (!key.startsWith('sb_publishable_')) return console.log('공개 키가 아니라서 멈춤');
  const parts = document.cookie.split('; ').map((c) => c.split('='))
    .filter(([n]) => n.startsWith(`sb-${REF}-auth-token`))
    .sort(([a], [b]) => (Number(a.split('.').pop()) || 0) - (Number(b.split('.').pop()) || 0));
  if (!parts.length) return console.log('로그인 쿠키가 없어 멈춤');
  let raw = decodeURIComponent(parts.map(([, v]) => v).join(''));
  if (raw.startsWith('base64-')) {
    const b = raw.slice(7).replace(/-/g, '+').replace(/_/g, '/');
    raw = new TextDecoder().decode(Uint8Array.from(atob(b + '='.repeat((4 - (b.length % 4)) % 4)), (ch) => ch.charCodeAt(0)));
  }
  const s = JSON.parse(raw);
  const call = async (method, path, body) => {
    const r = await fetch(`https://${REF}.supabase.co/rest/v1/${path}`, {
      method, body: body && JSON.stringify(body),
      headers: { apikey: key, Authorization: `Bearer ${s.access_token}`, 'Content-Type': 'application/json' },
    });
    let data = null; try { data = JSON.parse(await r.text()); } catch { /* 본문 없음 */ }
    return { status: r.status, data };
  };
  const msg = ({ status, data }) => `${status} ${data?.code ?? ''} ${typeof data?.message === 'string' ? data.message : ''}`.trim();
  const isBlocked = (res) => res.data?.code === '42501' || (typeof res.data?.message === 'string' && res.data.message.startsWith('막힘'));

  const sanity = await call('GET', 'qz_contests?select=id&limit=1');
  if (sanity.status !== 200) return console.log(`기준 요청 실패로 멈춤: ${sanity.status}`);
  const role = (await call('GET', `qz_profiles?select=role&user_id=eq.${s.user.id}`)).data?.[0]?.role;
  const rows = [];
  if (role === 'player') {
    const r5 = await call('POST', 'rpc/qz_start_attempt', { p_contest_id: C5 });
    rows.push(`R05 | 응시한 대회5에 qz_start_attempt 다시 | 기대: 막힘(이미 응시) | 결과: ${msg(r5)} | ${isBlocked(r5) ? '통과' : '뚫림'}`);
    const r9 = await call('POST', 'rpc/qz_my_answers', { p_contest_id: C5 });
    const rowsArr = Array.isArray(r9.data?.rows) ? r9.data.rows : [];
    const filled = rowsArr.filter((r) => r.correct_choice_text !== null && r.correct_choice_text !== undefined).length;
    const keys = rowsArr[0] ? Object.keys(rowsArr[0]) : [];
    const ok9 = r9.status === 200 && r9.data?.revealed === false && filled === 0
      && !keys.includes('correct_choice') && !keys.includes('is_correct');
    rows.push(`R09 | 공개 전 qz_my_answers(대회5) | 기대: revealed=false, 정답 칸 모두 null | 결과: ${r9.status} revealed=${r9.data?.revealed} 점수=${r9.data?.score} 행 ${rowsArr.length}개, 정답 칸 채워진 행 ${filled}개, 행 키 ${JSON.stringify(keys)} | ${ok9 ? '통과' : '뚫림'}`);
  } else if (role === 'setter') {
    const st = new Date(Date.now() + 3600e3).toISOString();
    const en = new Date(Date.now() + 7200e3).toISOString();
    const r4 = await call('POST', 'rpc/qz_update_contest', { p_id: C5, p_title: '시험용 대회5(응시 화면 점검용)', p_starts_at: st, p_ends_at: en });
    rows.push(`R04 | 시작한 대회5에 앞날 시각으로 qz_update_contest | 기대: 막힘(시작한 대회) | 결과: ${msg(r4)} | ${isBlocked(r4) ? '통과' : '뚫림'}`);
  }
  const text = [`직접 요청 시험 보충(대회5) ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })} KST | 역할: ${role}`].concat(rows).join('\n');
  console.log(text);
  return text;
})();
