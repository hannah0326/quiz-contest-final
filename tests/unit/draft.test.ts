// 작성: 2026-12-11 00:51 KST
// 과제 12 AI 초안: 모델 응답 검사(parseDraft)와 OpenRouter 호출 실패 처리(requestDrafts)
import { describe, expect, it } from 'vitest';
import { parseDraft, requestDrafts } from '@/lib/ai/draft';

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
