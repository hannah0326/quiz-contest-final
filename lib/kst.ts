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

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** DB 시각(ISO 문자열) → 화면용 한국 시각 「YYYY-MM-DD HH:mm」. 서버 시간대 설정에 기대지 않음(과제 10) */
export function formatKst(iso: string): string {
  const kst = new Date(Date.parse(iso) + KST_OFFSET_MS).toISOString();
  return `${kst.slice(0, 10)} ${kst.slice(11, 16)}`;
}

export type ContestStatus = '시작 전' | '진행 중' | '끝남';

/** 대회 상태. 시작 시각부터 종료 시각 전까지 진행 중(DB의 응시 시작 규칙과 같은 경계) */
export function contestStatus(startsAt: string, endsAt: string, nowMs: number): ContestStatus {
  if (nowMs < Date.parse(startsAt)) return '시작 전';
  if (nowMs < Date.parse(endsAt)) return '진행 중';
  return '끝남';
}
