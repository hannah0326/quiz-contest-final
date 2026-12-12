// 작성: 2026-12-13 00:40 KST
// 이탈 기록 시험대: 별도 프로필의 실제 크롬을 띄워 상황마다 이탈 기록 요청(recordLeave) 수를 셈
// 실행: node docs/evidence/raw/E45-leave-lab.mjs <앱 주소> <크롬 실행 파일> <임시 프로필 폴더> [상황 이름 일부]
// 준비: app/leave-lab/page.tsx(실제 AttemptForm을 로그인 없이 여는 임시 화면, 커밋하지 않음)
import { spawn } from 'node:child_process';
const [, , BASE, CHROME, PROFILE, ONLY = ''] = process.argv;
const LAB = BASE + '/leave-lab', HOME = BASE + '/', ID = '00000000-0000-0000-0000-0000000000ab', PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--no-first-run', '--no-default-browser-check', '--window-size=1000,700', 'about:blank']);
let info; for (let i = 0; i < 40 && !info; i++) { await sleep(300); info = await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.json()).catch(() => null); }
const ws = new WebSocket(info.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let seq = 0, count = 0, log = []; const wait = new Map(), sess = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) { wait.get(m.id)?.(m); return; }
  if (m.method === 'Network.requestWillBeSent' && m.params.request.method === 'POST' && (m.params.request.postData ?? '').includes(ID)) count++;
  if (m.method === 'Runtime.consoleAPICalled' && m.params.args[0]?.value === 'EV') log.push(m.params.args[1].value + (process.env.EV === '2' ? '@' + new Date().toTimeString().slice(0, 8) + '.' + String(Date.now() % 1000).padStart(3, '0') : ''));
};
const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; wait.set(id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); setTimeout(() => r({}), 15000); });
const SPY = `for (const [t,n] of [[window,'blur'],[window,'focus'],[window,'beforeunload'],[window,'pagehide'],[window,'pageshow'],[document,'visibilitychange']]) t.addEventListener(n, (e) => console.log('EV', location.pathname + ':' + n + (n==='visibilitychange' ? '=' + document.visibilityState : n.startsWith('page') ? '(persisted=' + e.persisted + ')' : '')), true);`;
async function open(url, opt = {}) {
  const t = (await send('Target.createTarget', { url: 'about:blank', ...opt })).result.targetId;
  const s = (await send('Target.attachToTarget', { targetId: t, flatten: true })).result.sessionId; sess.set(t, s);
  for (const d of ['Page', 'Network', 'Runtime']) await send(d + '.enable', {}, s);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: SPY }, s);
  const p = {
    t, s,
    go: (u) => send('Page.navigate', { url: u }, s), ev: async (x) => (await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }, s)).result?.result?.value,
    reload: () => send('Page.reload', {}, s), front: () => send('Target.activateTarget', { targetId: t }), close: async () => { await send('Page.close', {}, s); await sleep(600); },
    net: (latency) => send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: -1, uploadThroughput: -1 }, s), stop: () => send('Page.stopLoading', {}, s),
    logo: () => p.ev(`document.querySelector('a.site-logo').click()`), soft: (u) => p.ev(`window.next.router.push(${JSON.stringify(u)})`), back: () => p.ev('history.back()'),
  };
  if (url !== 'about:blank') { await p.go(url); await sleep(2200); }
  return p;
}
const W = 1800;
// [이름, 바라는 횟수, 할 일]
const CASES = [
  ['01 처음 열고 가만히 있음', 0, async () => { await sleep(W); }],
  ['02 새로 고침 3번', 0, async (a) => { for (let i = 0; i < 3; i++) { await a.reload(); await sleep(W); } }],
  ['03 location.reload() 2번', 0, async (a) => { for (let i = 0; i < 2; i++) { await a.ev('location.reload()'); await sleep(W); } }],
  ['04 느린 새로 고침(응답 3초 늦음)', 0, async (a) => { await a.net(3000); await a.reload(); await sleep(8000); await a.net(0); await sleep(W); }],
  ['05 아주 느린 새로 고침(응답 8초 늦음)', 0, async (a) => { await a.net(8000); await a.reload(); await sleep(19000); await a.net(0); await sleep(W); }],
  ['06 다른 탭에 갔다 옴', 1, async (a, b) => { await b.front(); await sleep(W); await a.front(); await sleep(W); }],
  ['07 다른 탭에 2번 갔다 옴', 2, async (a, b) => { for (let i = 0; i < 2; i++) { await b.front(); await sleep(W); await a.front(); await sleep(W); } }],
  ['08 새 창을 열었다 돌아옴', 1, async (a) => { const w = await open('about:blank', { newWindow: true }); await w.front(); await sleep(W); await a.front(); await sleep(W); await w.close(); }],
  ['09 로고로 나갔다가 돌아옴', 1, async (a) => { await a.logo(); await sleep(W); await a.back(); await sleep(W); }],
  ['10 로고로 나가 있는 동안 탭 전환, 돌아옴', 1, async (a, b) => { await a.logo(); await sleep(W); await b.front(); await sleep(W); await a.front(); await sleep(W); await a.back(); await sleep(W); }],
  ['11 로고로 나갔다 돌아온 뒤 새로 고침', 1, async (a) => { await a.logo(); await sleep(W); await a.back(); await sleep(W); await a.reload(); await sleep(W); }],
  ['12 탭을 닫고 새 탭에서 다시 엶', 1, async (a) => { await a.close(); await open(LAB); await sleep(W); }],
  ['13 탭을 닫고 새 탭에서 연 뒤 새로 고침 2번', 1, async (a) => { await a.close(); const c = await open(LAB); for (let i = 0; i < 2; i++) { await c.reload(); await sleep(W); } }],
  ['14 다른 탭으로 간 뒤 응시 탭을 닫고 다시 엶(나간 것은 한 번)', 1, async (a, b) => { await b.front(); await sleep(W); await a.close(); await open(LAB); await sleep(W); }],
  ['15 주소창으로 첫 화면에 갔다가 주소로 돌아옴', 1, async (a) => { await a.go(HOME); await sleep(W); await a.go(LAB); await sleep(W); }],
  ['16 주소창으로 첫 화면에 갔다가 뒤로 가기', 1, async (a) => { await a.go(HOME); await sleep(W); await a.back(); await sleep(W); }],
  ['17 주소창으로 첫 화면에 가서 거기서 새로 고침한 뒤 앱 링크로 돌아옴', 1, async (a) => { await a.go(HOME); await sleep(W); await a.reload(); await sleep(W); await a.soft('/leave-lab'); await sleep(W); }],
  ['18 새로 고침을 누르고 바로 멈춘 뒤 6초 있다가 탭 전환', 1, async (a, b) => { await a.net(4000); a.reload(); await sleep(500); await a.stop(); await a.net(0); await sleep(6000); await b.front(); await sleep(W); await a.front(); await sleep(W); }],
  ['19 같은 응시를 새 탭에 하나 더 열었다가 그 탭을 닫고 원래 탭을 새로 고침', 1, async (a) => { const c = await open(LAB); await sleep(W); await c.close(); await a.front(); await sleep(W); await a.reload(); await sleep(W); }],
  ['20 새로 고침하자마자(응답 3초) 다른 탭에 갔다 옴', 1, async (a, b) => { await a.net(3000); a.reload(); await sleep(500); await b.front(); await sleep(8000); await a.front(); await a.net(0); await sleep(W); }],
  ['21 탭을 닫고 새 탭에서 연 뒤 탭 전환, 로고 이동까지', 3, async (a, b) => { await a.close(); const c = await open(LAB); await b.front(); await sleep(W); await c.front(); await sleep(W); await c.logo(); await sleep(W); await c.back(); await sleep(W); }],
];
let bad = 0; console.log(`브라우저: ${info.Browser}, 앱: ${BASE}`);
for (const [name, want, run] of CASES.filter((c) => c[0].includes(ONLY))) {
  const b = await open('about:blank'); const a = await open(LAB); await a.ev('localStorage.clear(); sessionStorage.clear()'); await a.front(); await sleep(1300); count = 0; log = [];
  await run(a, b); const ok = count === want; if (!ok) bad++;
  console.log(`${ok ? '맞음' : '틀림'} | ${name} | 바람 ${want} | 실제 ${count}`); if (process.env.EV) console.log('   이벤트: ' + log.join(' > '));
  const { result } = await send('Target.getTargets'); const keep = result.targetInfos.filter((t) => t.type === 'page'); const base = await send('Target.createTarget', { url: 'about:blank' });
  for (const t of keep) await send('Target.closeTarget', { targetId: t.targetId }); await sleep(300); void base;
}
console.log(`합계: 틀림 ${bad}개`); await send('Browser.close'); setTimeout(() => { chrome.kill(); process.exit(0); }, 800);
