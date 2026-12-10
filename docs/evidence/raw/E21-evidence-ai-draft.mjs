// 작성: 2026-12-11 01:05 KST
// E21 재현: 과제 12 AI 초안 검토 지적을 고치기 전·후 같은 방법으로 보여 줌(실제 AI는 부르지 않고 응답을 정해 둔 fetch를 씀)
// 실행: node --no-warnings --conditions=react-server docs/evidence/raw/E21-evidence-ai-draft.mjs
// 고친 뒤 판은 import 'server-only'가 있어, Next 빌드가 하는 것처럼 Next 안의 빈 모듈로 이어 줌(첫 실행에서 패키지를 못 찾아 더함)
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({
  resolve: (spec, ctx, next) => next(spec === 'server-only' ? 'next/dist/compiled/server-only/empty.js' : spec, ctx),
});
const { parseDraft, requestDrafts } = await import('../../../lib/ai/draft.ts');

const ONE = { body: '목성은?', choices: ['a', 'b', 'c', 'd'], correct: 1, criterion: '', evidence: 'x', evidence_source: 'y' };
const sent = [];
const fakeFetch = async (url, init) => {
  sent.push(JSON.parse(init.body));
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ questions: [ONE] }) } }] }), { status: 200 });
};
const lines = (file, re) =>
  readFileSync(new URL('../../../' + file, import.meta.url), 'utf8')
    .split(/\r?\n/)
    .map((t, i) => `${i + 1}: ${t}`)
    .filter((t) => re.test(t));

console.log('--- 1. 시간 초과(배포 함수 제한과 비교), 페이지 maxDuration');
console.log(lines('lib/ai/draft.ts', /TIMEOUT_MS =/).join('\n') || '(없음)');
console.log('page maxDuration:', lines('app/contests/[id]/page.tsx', /maxDuration/).join(' ') || '(없음)');

console.log('--- 2. 요청 옵션: require_parameters, max_tokens');
await requestDrafts('목성은 크다.', { apiKey: 'k', model: 'm', fetchFn: fakeFetch });
console.log('provider =', JSON.stringify(sent[0].provider), '/ max_tokens =', JSON.stringify(sent[0].max_tokens));

console.log('--- 3. AI 초안 저장이 막힐 때 결과 글(app/actions/questions.ts)');
console.log(lines('app/actions/questions.ts', /AI 초안을 저장하지 못함|startsWith\('막힘'\)/).join('\n'));

console.log('--- 4. server-only 표시(lib/ai/draft.ts)');
console.log(lines('lib/ai/draft.ts', /server-only/).join('\n') || '(없음)');

console.log('--- 5. 근거 문장 복사 지시(프롬프트)');
console.log(lines('lib/ai/draft.ts', /evidence에는|문항 .*개/).join('\n'));

console.log('--- 6. 자료 길이 상한: 3만 자 자료로 부름');
const before = sent.length;
try {
  await requestDrafts('가'.repeat(30000), { apiKey: 'k', model: 'm', fetchFn: fakeFetch });
  console.log('AI 호출 횟수 +', sent.length - before, '(막지 않음)');
} catch (e) {
  console.log('막힘:', e.message, '/ AI 호출 횟수 +', sent.length - before);
}

console.log('--- 7. 초안 개수 상한: 모델이 8개를 돌려줄 때');
console.log('저장할 초안 수 =', parseDraft(JSON.stringify({ questions: Array(8).fill(ONE) })).length);
