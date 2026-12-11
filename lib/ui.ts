// 작성: 2026-12-12 01:09 KST
// 화면 꾸밈(과제 14 디자인): result 문구의 첫 낱말로 색 종류를 정함(data-tone). 문구와 표지는 그대로 둠
export type Tone = 'ok' | 'late' | 'block' | 'fail' | 'info';

const PREFIX: [string, Tone][] = [
  ['제출', 'ok'],
  ['지각', 'late'],
  ['막힘', 'block'],
  ['실패', 'fail'],
];

export function toneOf(text: string): Tone {
  return PREFIX.find(([p]) => text.startsWith(p))?.[1] ?? 'info';
}
