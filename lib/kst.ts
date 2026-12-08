// 작성: 2026-12-09 04:24 KST
// 시각 칸 값을 한국 시각(+09:00)으로 해석함(공고 2.6.10항, PRD F8)
// 배포 서버의 시간대가 한국이 아닐 수 있으므로, 서버 설정에 기대지 않고 오프셋을 직접 붙임

const PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?$/;

/** 시각 칸 값 → ISO 8601 UTC 문자열. 형식이 틀리면 null */
export function parseKstInput(value: string): string | null {
  const text = value.trim();
  const match = PATTERN.exec(text);
  if (!match) return null;
  const withOffset = match[3] ? text : `${text}+09:00`;
  const time = Date.parse(withOffset);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}
