// 작성: 2026-12-09 04:17 KST
// 화면 아래쪽 표시용 도우미(공고 2.6.9항)

/** 커밋 번호의 앞 7자리. 로컬 실행처럼 값이 없으면 'local' */
export function shortSha(sha: string | undefined): string {
  return sha ? sha.slice(0, 7) : 'local';
}
