// 작성: 2026-12-11 00:52 KST
// AI 문항 초안(공고 2.5절): OpenRouter 호출과 응답 검사
// 키는 부르는 쪽(서버 액션)이 서버 환경 변수에서 읽어 넘김. 이 파일은 키를 읽지 않음
// 모델 응답은 믿지 않고 형식을 검사함. 승인 조건 4가지는 승인할 때 DB 함수가 다시 확인함
// 고침 2026-12-11 KST(AI 연동 검토 1, 보안 리뷰 4, E21): server-only, 시간 초과 45초, require_parameters·max_tokens,
//   근거 복사 지시 보강, 실패 글에 손 입력 안내, 자료 2만 자·초안 5개 상한(공고에 정한 값이 없어 비용을 막으려고 정함)
import 'server-only';

export type DraftQuestion = {
  body: string;
  choices: [string, string, string, string];
  correct: 1 | 2 | 3 | 4;
  criterion: string;
  evidence: string;
  evidence_source: string;
};

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
// 배포 함수 제한(페이지 maxDuration = 60)보다 짧게 해 플랫폼보다 먼저 「실패」 글을 냄
export const AI_TIMEOUT_MS = 45_000;
export const MAX_SOURCE_CHARS = 20_000;
const MAX_DRAFTS = 5;
const MAX_TOKENS = 2000;

const MANUAL_HINT = '아래 「문항 넣기」 칸에 손으로 넣어 주세요';

// AI 초안 단추의 실패 글. DB가 「막힘」을 줘도 AI 단계의 실패이므로 「실패」로 시작하고 손 입력 칸을 안내함
export function aiFailMessage(reason: string, saved?: number): string {
  const done = saved === undefined ? '' : `(${saved}개 저장됨)`;
  return `실패: ${reason}${done}. ${MANUAL_HINT}`;
}

function isText(v: unknown): v is string {
  return typeof v === 'string';
}

function checkOne(x: unknown, i: number): DraftQuestion {
  const q = x as Record<string, unknown>;
  const where = `${i + 1}번 초안`;
  if (!q || typeof q !== 'object') throw new Error(`${where}: 객체가 아님`);
  if (!isText(q.body) || !q.body.trim()) throw new Error(`${where}: 본문 없음`);
  if (!Array.isArray(q.choices) || q.choices.length !== 4 || !q.choices.every(isText)) {
    throw new Error(`${where}: 선택지가 4개가 아님`);
  }
  if (q.correct !== 1 && q.correct !== 2 && q.correct !== 3 && q.correct !== 4) {
    throw new Error(`${where}: 정답 번호가 1~4가 아님`);
  }
  if (!isText(q.criterion) || !isText(q.evidence) || !isText(q.evidence_source)) {
    throw new Error(`${where}: 기준·근거·출처 칸이 글이 아님`);
  }
  return {
    body: q.body,
    choices: q.choices as DraftQuestion['choices'],
    correct: q.correct,
    criterion: q.criterion,
    evidence: q.evidence,
    evidence_source: q.evidence_source,
  };
}

// 모델이 돌려준 글을 초안 배열로 바꿈. 형식이 틀리면 예외
export function parseDraft(raw: string): DraftQuestion[] {
  const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('AI 응답이 JSON이 아님');
  }
  const list = Array.isArray(data) ? data : (data as { questions?: unknown })?.questions;
  if (!Array.isArray(list) || list.length === 0) throw new Error('AI 응답에 문항이 없음');
  return list.slice(0, MAX_DRAFTS).map(checkOne);
}

const SYSTEM = [
  '너는 퀴즈 출제를 돕는다. 사용자가 준 자료만 보고 4지선다 문항을 최대 3개 한국어로 만든다. 근거로 그대로 복사할 문장이 없으면 더 적게 만든다.',
  '규칙:',
  '1. evidence에는 자료에 있는 문장 하나를 글자 하나, 문장부호 하나 바꾸지 말고 자료에서 그대로 복사해 넣는다. 요약·번역·말줄임·두 문장 잇기·표현 바꾸기를 하지 않는다. 내보내기 전에 evidence가 자료에 그대로 있는지 다시 확인한다.',
  '2. 정답은 그 evidence 문장만으로 확인되어야 한다.',
  '3. 본문이나 선택지에 「가장」「최초」「최고」「제일」「최대」「최소」라는 글자가 들어 있으면(낱말의 일부여도 해당) criterion에 무엇으로 잰 것인지와 언제 기준인지를 적는다. 해당하지 않으면 빈 글.',
  '4. evidence_source에는 자료를 어디서 가져왔는지(자료에 적힌 출처, 없으면 「출제자 제공 자료」)를 적는다.',
  '5. 선택지 4개는 비어 있지 않고 서로 다르게 하고, correct는 정답 선택지 번호(1~4)다.',
  '자료 밖의 지식으로 문항을 만들지 않는다.',
].join('\n');

const SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          body: { type: 'string' },
          choices: { type: 'array', items: { type: 'string' } },
          correct: { type: 'integer' },
          criterion: { type: 'string' },
          evidence: { type: 'string' },
          evidence_source: { type: 'string' },
        },
        required: ['body', 'choices', 'correct', 'criterion', 'evidence', 'evidence_source'],
        additionalProperties: false,
      },
    },
  },
  required: ['questions'],
  additionalProperties: false,
};

export type DraftOptions = { apiKey: string | undefined; model: string; fetchFn?: typeof fetch };

// 자료로 OpenRouter를 불러 초안을 받음. 실패하면 까닭을 담은 예외(키 값은 담지 않음)
export async function requestDrafts(source: string, opts: DraftOptions): Promise<DraftQuestion[]> {
  if (!opts.apiKey) throw new Error('AI 키가 설정되지 않음');
  if (!source.trim()) throw new Error('자료가 비어 있음');
  if (source.length > MAX_SOURCE_CHARS) throw new Error('AI 초안은 자료 2만 자까지만 만듦');
  const fetchFn = opts.fetchFn ?? fetch;
  let res: Response;
  try {
    res = await fetchFn(OPENROUTER_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${opts.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: opts.model,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: `자료:\n${source}` },
        ],
        response_format: { type: 'json_schema', json_schema: { name: 'quiz_drafts', strict: true, schema: SCHEMA } },
        temperature: 0.3,
        max_tokens: MAX_TOKENS,
        // response_format을 지원하지 않는 제공자로 보내지 않음(지원 모델이 없으면 HTTP 오류로 분명히 실패)
        provider: { require_parameters: true },
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });
  } catch (e) {
    const timeout = e instanceof Error && e.name === 'TimeoutError';
    throw new Error(timeout ? 'AI 응답 시간 초과' : 'AI 서버에 연결하지 못함');
  }
  if (!res.ok) throw new Error(`AI 서버 오류(HTTP ${res.status})`);
  const data = (await res.json().catch(() => null)) as { choices?: { message?: { content?: unknown } }[] } | null;
  const content = data?.choices?.[0]?.message?.content;
  if (!isText(content)) throw new Error('AI 응답에 내용이 없음');
  return parseDraft(content);
}
