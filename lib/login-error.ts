// 작성: 2026-12-11 00:33 KST
// /login?error=코드 → 화면 글(보안 리뷰 2 지적 2번)
// 주소에 넣은 글을 그대로 보여 주면 가짜 안내 링크를 만들 수 있으므로, 정해 둔 코드만 정해 둔 문구로 바꿈
// 고침 2026-12-11 KST(보안 리뷰 3 C, E19): 문구 표 하나에서 코드 타입을 만듦. 표에 없는 이름(toString, __proto__)은 Object.hasOwn으로 거름
const MESSAGES = {
  'github-start': '실패: 깃허브 로그인을 시작하지 못함',
  'github-callback': '실패: 깃허브 로그인을 마치지 못함',
} as const;

export type LoginErrorCode = keyof typeof MESSAGES;

export function loginErrorMessage(code: string | string[] | undefined): string | undefined {
  return typeof code === 'string' && Object.hasOwn(MESSAGES, code) ? MESSAGES[code as LoginErrorCode] : undefined;
}
