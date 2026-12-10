// 작성: 2026-12-11 00:51 KST
// 과제 12 AI 초안: 모델 응답 검사(parseDraft)와 OpenRouter 호출 실패 처리(requestDrafts)
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { AI_TIMEOUT_MS, aiFailMessage, MAX_SOURCE_CHARS, parseDraft, requestDrafts } from '@/lib/ai/draft';

const ONE = {
  body: '자료에 나온 가장 큰 행성은?',
  choices: ['목성', '토성', '지구', '화성'],
  correct: 1,
  criterion: '지름 기준, 자료 작성 시점',
  evidence: '목성은 태양계에서 가장 큰 행성이다.',
  evidence_source: '교과서 3장',
};

describe('parseDraft', () => {
  it('올바른 JSON({ questions: [...] })이면 문항 배열을 돌려줌', () => {
    const out = parseDraft(JSON.stringify({ questions: [ONE] }));
    expect(out).toHaveLength(1);
    expect(out[0]).toEqual(ONE);
  });

  it('선택지가 3개면 예외', () => {
    expect(() => parseDraft(JSON.stringify({ questions: [{ ...ONE, choices: ['a', 'b', 'c'] }] }))).toThrow();
  });

  it('정답 번호가 5면 예외', () => {
    expect(() => parseDraft(JSON.stringify({ questions: [{ ...ONE, correct: 5 }] }))).toThrow();
  });

  it('JSON이 아니면 예외', () => {
    expect(() => parseDraft('문항을 만들 수 없습니다')).toThrow();
  });

  it('문항이 하나도 없으면 예외', () => {
    expect(() => parseDraft(JSON.stringify({ questions: [] }))).toThrow();
  });

  // 고침 2026-12-11(AI 연동 검토 1, 보안 리뷰 4, E21): 모델이 많이 돌려줘도 5개까지만 저장
  it('문항이 8개 와도 앞의 5개만 돌려줌', () => {
    expect(parseDraft(JSON.stringify({ questions: Array(8).fill(ONE) }))).toHaveLength(5);
  });

  it('코드 블록(```json)으로 감싼 JSON도 읽음', () => {
    const raw = '```json\n' + JSON.stringify({ questions: [ONE] }) + '\n```';
    expect(parseDraft(raw)).toHaveLength(1);
  });
});

// 실제 네트워크 대신 응답을 정해 둔 fetch를 넣어 부름
function fakeFetch(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fn = async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(JSON.stringify(body), { status });
  };
  return { fn: fn as typeof fetch, calls };
}

describe('requestDrafts', () => {
  it('키가 없으면 부르지 않고 「키」를 말하는 예외', async () => {
    const f = fakeFetch(200, {});
    await expect(requestDrafts('자료', { apiKey: undefined, model: 'm', fetchFn: f.fn })).rejects.toThrow(/키/);
    expect(f.calls).toHaveLength(0);
  });

  it('자료가 비어 있으면 부르지 않고 예외', async () => {
    const f = fakeFetch(200, {});
    await expect(requestDrafts('   ', { apiKey: 'k', model: 'm', fetchFn: f.fn })).rejects.toThrow(/자료/);
    expect(f.calls).toHaveLength(0);
  });

  it('응답이 HTTP 오류면 상태 번호를 담은 예외', async () => {
    const f = fakeFetch(401, { error: { message: 'No auth' } });
    await expect(requestDrafts('자료', { apiKey: 'k', model: 'm', fetchFn: f.fn })).rejects.toThrow(/401/);
  });

  it('성공하면 OpenRouter 주소로 모델·자료를 보내고 초안을 돌려줌', async () => {
    const f = fakeFetch(200, { choices: [{ message: { content: JSON.stringify({ questions: [ONE] }) } }] });
    const out = await requestDrafts('목성은 태양계에서 가장 큰 행성이다.', { apiKey: 'k', model: 'test/model', fetchFn: f.fn });
    expect(out).toEqual([ONE]);
    expect(f.calls[0].url).toBe('https://openrouter.ai/api/v1/chat/completions');
    const sent = JSON.parse(String(f.calls[0].init.body));
    expect(sent.model).toBe('test/model');
    expect(JSON.stringify(sent.messages)).toContain('목성은 태양계에서 가장 큰 행성이다.');
  });
});

// 고침 2026-12-11(AI 연동 검토 1, 보안 리뷰 4, E21)
describe('AI 초안 검토 지적 고침', () => {
  it('요청에 require_parameters와 max_tokens를 넣음', async () => {
    const f = fakeFetch(200, { choices: [{ message: { content: JSON.stringify({ questions: [ONE] }) } }] });
    await requestDrafts('자료', { apiKey: 'k', model: 'm', fetchFn: f.fn });
    const sent = JSON.parse(String(f.calls[0].init.body));
    expect(sent.provider).toEqual({ require_parameters: true });
    expect(sent.max_tokens).toBeGreaterThan(0);
  });

  it('근거 문장은 문장부호까지 그대로 복사하고, 문항은 최대 3개라고 지시함', async () => {
    const f = fakeFetch(200, { choices: [{ message: { content: JSON.stringify({ questions: [ONE] }) } }] });
    await requestDrafts('자료', { apiKey: 'k', model: 'm', fetchFn: f.fn });
    const system = JSON.parse(String(f.calls[0].init.body)).messages[0].content as string;
    expect(system).toContain('문장부호');
    expect(system).toContain('최대 3개');
  });

  it('시간 초과는 배포 함수 제한(60초)보다 짧음', () => {
    expect(AI_TIMEOUT_MS).toBeLessThan(60_000);
  });

  it('시간이 넘으면 「시간 초과」 예외', async () => {
    const slow = (async () => {
      throw Object.assign(new Error('t'), { name: 'TimeoutError' });
    }) as unknown as typeof fetch;
    await expect(requestDrafts('자료', { apiKey: 'k', model: 'm', fetchFn: slow })).rejects.toThrow(/시간 초과/);
  });

  it('자료가 2만 자를 넘으면 부르지 않고 예외, 2만 자는 부름', async () => {
    expect(MAX_SOURCE_CHARS).toBe(20_000);
    const f = fakeFetch(200, { choices: [{ message: { content: JSON.stringify({ questions: [ONE] }) } }] });
    await expect(requestDrafts('가'.repeat(20_001), { apiKey: 'k', model: 'm', fetchFn: f.fn })).rejects.toThrow(/2만/);
    expect(f.calls).toHaveLength(0);
    await requestDrafts('가'.repeat(20_000), { apiKey: 'k', model: 'm', fetchFn: f.fn });
    expect(f.calls).toHaveLength(1);
  });

  it('AI 실패 글은 DB가 「막힘」을 줘도 「실패」로 시작하고 저장 개수와 손 입력 안내를 담음', () => {
    const msg = aiFailMessage('막힘: 대회가 이미 시작됨', 1);
    expect(msg.startsWith('실패:')).toBe(true);
    expect(msg).toContain('1개');
    expect(msg).toContain('문항 넣기');
    expect(aiFailMessage('AI 키가 설정되지 않음').startsWith('실패: AI 키가 설정되지 않음')).toBe(true);
  });

  it('lib/ai/draft.ts는 server-only로 표시됨(브라우저 코드에서 가져오면 빌드가 막음)', () => {
    expect(readFileSync('lib/ai/draft.ts', 'utf8')).toMatch(/^import 'server-only';$/m);
  });
});
