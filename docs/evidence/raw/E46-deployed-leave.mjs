// 작성: 2026-12-13 01:14 KST
// 배포 앱에서 응시자3이 로그인한 실제 크롬(포트 9333)으로 이탈 상황을 만들고, 응시 화면에 보인 횟수를 한 단계씩 적음
// 실행: node docs/evidence/raw/E46-deployed-leave.mjs <준비|가|나|다> <대회 id>
import { writeFileSync } from 'node:fs';
const [, , STAGE, CID] = process.argv;
const U = 'https://quiz-contest-final-swart.vercel.app', C = `${U}/contests/${CID}`, A = `${C}/attempt`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), W = 2500;
const info = await fetch('http://127.0.0.1:9333/json/version').then((r) => r.json());
const ws = new WebSocket(info.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let seq = 0; const wait = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)?.(m); };
const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; wait.set(id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); setTimeout(() => r({}), 15000); });
async function attach(t) {
  const s = (await send('Target.attachToTarget', { targetId: t, flatten: true })).result.sessionId; await send('Page.enable', {}, s);
  const ev = async (x) => (await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }, s)).result?.result?.value;
  const p = {
    t, ev, go: (u) => send('Page.navigate', { url: u }, s), reload: () => send('Page.reload', {}, s), front: () => send('Target.activateTarget', { targetId: t }),
    close: async () => { await send('Page.close', {}, s); await sleep(1500); },
    until: async (x, ms = 12000) => { for (let i = 0; i < ms / 200; i++) { if (await ev(x)) return true; await sleep(200); } return false; },
    click: async (q) => { const ok = await p.until(`!!document.querySelector(${JSON.stringify(q)})`); await ev(`document.querySelector(${JSON.stringify(q)})?.click()`); return ok; },
    shot: async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }, s); if (r.result) writeFileSync(`docs/evidence/img/${n}.png`, Buffer.from(r.result.data, 'base64')); },
  };
  return p;
}
const open = async (url, opt = {}) => attach((await send('Target.createTarget', { url, ...opt })).result.targetId);
const pages = async () => (await send('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page' && !t.url.startsWith('chrome'));
const COUNT = `(() => { const v = [...document.querySelectorAll('p')].filter((p) => p.offsetParent).map((p) => p.innerText.match(/응시 화면을 (\\d+)번/)).find(Boolean); return v ? Number(v[1]) : null; })()`;
const clock = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 23);
const note = async (p, name, want) => { const n = await p.ev(COUNT); console.log(`${clock()} | ${name} | 바람 ${want} | 응시 화면 ${n ?? '(안 보임)'}${n === null ? '' : n === want ? ' | 맞음' : ' | 틀림'}`); };
const onAttempt = (p) => p.until(`${COUNT} !== null`);
const ps = await pages();

if (STAGE === '준비') {
  const a = await attach(ps[0].targetId); await a.go(U + '/'); await sleep(2500);
  console.log(await a.ev(`document.querySelector('header')?.innerText.replace(/\\s+/g, ' ')`), '|', await a.ev(`document.querySelector('[data-testid=build-sha]')?.innerText`));
  const b = await open('about:blank'); await b.front(); await sleep(800); console.log('다른 탭 앞:', await a.ev('document.visibilityState + "/" + document.hasFocus()'));
  await a.front(); await sleep(800); console.log('돌아옴:', await a.ev('document.visibilityState + "/" + document.hasFocus()'));
  const w = await open('about:blank', { newWindow: true }); await w.front(); await sleep(800); console.log('새 창 앞:', await a.ev('document.visibilityState + "/" + document.hasFocus()'));
  await w.close(); await a.front(); await sleep(800); console.log('돌아옴:', await a.ev('document.visibilityState + "/" + document.hasFocus()'));
  await a.go(C); await sleep(2000); console.log(await a.ev(`document.querySelector('main').innerText.replace(/\\s+/g, ' ').slice(0, 300)`));
}
if (STAGE === '가') {
  const a = await attach(ps.find((p) => p.url.startsWith(U)).targetId), b = await attach(ps.find((p) => p.url === 'about:blank').targetId);
  await a.front(); await a.go(C); await a.click('[data-testid=start-attempt]'); await onAttempt(a); await sleep(W); await note(a, '응시를 시작함', 0);
  for (let i = 1; i <= 3; i++) { await a.reload(); await sleep(W + 500); await onAttempt(a); await note(a, `새로 고침 ${i}번째`, 0); }
  await b.front(); await sleep(W); await note(a, '다른 탭으로 감', 1); await a.front(); await sleep(W); await note(a, '다른 탭에서 돌아옴', 1);
  const w = await open('about:blank', { newWindow: true }); await w.front(); await sleep(W); await note(a, '새 창으로 감', 2); await a.front(); await sleep(W); await w.close(); await note(a, '새 창에서 돌아옴', 2);
  await a.reload(); await sleep(W + 500); await onAttempt(a); await note(a, '새로 고침(서버가 다시 준 값)', 2); await a.shot('E46-02-attempt-stage-a');
}
if (STAGE === '나') {
  let a = await attach(ps.find((p) => p.url.startsWith(U)).targetId); const b = await attach(ps.find((p) => p.url === 'about:blank').targetId);
  const back = async () => { await a.click(`a[href="/contests/${CID}"]`); await a.click(`a[href="/contests/${CID}/attempt"]`); await onAttempt(a); await sleep(W); };
  await a.front(); await sleep(500); await a.click('a.site-logo'); await sleep(W); console.log(`${clock()} | 로고로 나감(바람 3) | 지금 주소 ${await a.ev('location.pathname')}`);
  await b.front(); await sleep(W); await a.front(); await sleep(W); console.log(`${clock()} | 나가 있는 동안 다른 탭에 갔다 옴(바람 3)`);
  await back(); await note(a, '「이어 풀기」로 돌아옴', 3); await a.reload(); await sleep(W + 500); await onAttempt(a); await note(a, '새로 고침(서버가 다시 준 값)', 3);
  await a.close(); console.log(`${clock()} | 응시 탭을 닫음(다시 열 때까지 바람 3)`); await sleep(W); a = await open(A); await a.front(); await onAttempt(a); await sleep(W); await note(a, '새 탭에서 다시 엶', 4);
  for (let i = 1; i <= 2; i++) { await a.reload(); await sleep(W + 500); await onAttempt(a); await note(a, `새 탭에서 새로 고침 ${i}번째`, 4); }
  await a.go(U + '/'); await sleep(W); console.log(`${clock()} | 주소로 첫 화면에 감(돌아올 때까지 바람 4)`); await a.go(A); await sleep(1000); await onAttempt(a); await sleep(W); await note(a, '주소로 돌아옴', 5);
  await b.front(); await sleep(W); await a.close(); await sleep(W); console.log(`${clock()} | 다른 탭으로 간 뒤 응시 탭을 닫음(바람 6)`); a = await open(A); await a.front(); await onAttempt(a); await sleep(W); await note(a, '다시 엶(나간 것은 한 번)', 6);
  await a.reload(); await sleep(W + 500); await onAttempt(a); await note(a, '새로 고침(서버가 다시 준 값)', 6); await a.shot('E46-03-attempt-stage-b');
}
if (STAGE === '다') {
  const a = await attach(ps.find((p) => p.url.startsWith(U)).targetId), b = await attach(ps.find((p) => p.url === 'about:blank').targetId);
  await a.front(); await a.ev(`document.querySelectorAll('[data-testid=attempt-question]').forEach((f) => f.querySelector('input').click())`); await sleep(500); await a.click('[data-testid=submit-answers]'); await a.until(`!!document.querySelector('[data-testid=result]')`); await sleep(1000);
  console.log(`${clock()} | 제출 | ${await a.ev(`document.querySelector('[data-testid=result]')?.innerText`)}`); await note(a, '제출 직후', 6);
  await b.front(); await sleep(W); await a.front(); await sleep(W); await note(a, '제출 뒤 다른 탭에 갔다 옴', 6); await a.shot('E46-04-attempt-submitted');
  await a.reload(); await sleep(W + 1000); console.log(`${clock()} | 제출 뒤 새로 고침 | ${await a.ev(`document.querySelector('[data-testid=result]')?.innerText`)}`);
}
ws.close(); process.exit(0);
