<!-- 작성: 2026-12-11 01:05 KST -->
# E21 과제 12 AI 초안: 클로드 구현의 빈틈을 서브에이전트 검토가 찾음, 사용자 결정에 따라 고침

## 가. 클로드가 틀렸다는 증거
- 고치기 전 커밋: `83ba0e4` `feat: AI 문항 초안과 실패 처리(서브에이전트 검토에서 고칠 점 발견, 고치기 전)`, 기록 `366d0b7`, 태그 `QUIZ_12_01`
- 찾은 것: `docs/review/ai-review-01-draft.md`(ai-integration-specialist), `docs/review/security-review-04-ai-draft.md`(security-reviewer)
- 사용자 결정(2026-12-11, 원문): 「AI 시간 초과 처리, 요청 옵션 추가, 수동 작성 안내, server-only, 근거 문장 복사 지시 수용할게. 수정해. 자료 길이 2만자와 AI 초안 최대 5개는 교수님의 공고에는 따로 정해진 게 없는걸로 알아. 너가 다시 확인해보고 틀리지 않는다면 적용해.」

## 판단 근거: 길이·개수 상한이 공고와 부딪히지 않는지
- 12/4 PDF 5쪽 2.5절, 6쪽 2.6.4항(`ai-draft`), 8쪽 2.6.10항(채점 프로그램이 넣는 값)과 MD 2.5·2.6절을 다시 봄: 자료 길이, 한 번에 만드는 초안 수에 대한 규칙 없음
- 문항 수 규칙은 「승인 문항 5개 이상 20개 이하여야 응시 시작」(MD 99행) 하나. 한 번에 5개까지 만들어도 여러 번 누르거나 손으로 넣어 20개까지 채울 수 있어 부딪히지 않음
- 채점 프로그램은 AI 단추를 한 번만 누르고 문항은 손으로 넣음(공고 2.5절 2번) → 상한이 채점 흐름을 막지 않음
- 자료 길이 상한은 AI 호출에만 걺. 자료 저장(`source-save`)과 손으로 넣는 문항에는 걸지 않음(공고에 없는 제한을 채점 흐름에 만들지 않으려고)

## 나. 고치기 전 판 재현(명령과 출력 원문)
사용자 터미널 패널 탭 「review3 before-fix」(c2). 같은 줄에서 `git log -1`이 먼저 찍힘. `git status`의 `??` 한 줄은 아직 커밋하지 않은 이 재현 스크립트뿐(앱 코드는 바뀌지 않음). 스크립트: `raw/E21-evidence-ai-draft.mjs`(AI는 실제로 부르지 않고 응답을 정해 둔 fetch를 씀)

```
PS C:\Users\shinh\Study_07> git log -1 --oneline; git status --short; node --no-warnings --conditions=react-server docs/evidence/raw/E21-evidence-ai-draft.mjs
366d0b7 (HEAD -> feat/quiz-app, tag: QUIZ_12_01) docs: 과제 12 검토 결과(보안 리뷰 4, AI 연동 검토 1), 확인 순서, 영어
재발 증거(E20)
?? docs/evidence/raw/E21-evidence-ai-draft.mjs
--- 1. 시간 초과(배포 함수 제한과 비교), 페이지 maxDuration
16: const TIMEOUT_MS = 60_000;
page maxDuration: (없음)
--- 2. 요청 옵션: require_parameters, max_tokens
provider = undefined / max_tokens = undefined
--- 3. AI 초안 저장이 막힐 때 결과 글(app/actions/questions.ts)
18:   return { ok: false, result: message?.startsWith('막힘') ? message : `실패: ${fallback}` };
95:       return blocked(error.message, `AI 초안을 저장하지 못함(${count}개 저장됨). ${MANUAL_HINT}`);
--- 4. server-only 표시(lib/ai/draft.ts)
(없음)
--- 5. 근거 문장 복사 지시(프롬프트)
61:   '너는 퀴즈 출제를 돕는다. 사용자가 준 자료만 보고 4지선다 문항 3개를 한국어로 만든다.',
63:   '1. evidence에는 자료의 문장을 한 글자도 바꾸지 말고 그대로 복사해 넣는다(요약·번역 금지).',
--- 6. 자료 길이 상한: 3만 자 자료로 부름
AI 호출 횟수 + 1 (막지 않음)
--- 7. 초안 개수 상한: 모델이 8개를 돌려줄 때
저장할 초안 수 = 8
```

읽는 법:
- 1: 시간 초과 60초가 함수 제한과 같거나 길고 페이지에 제한 설정이 없음 → 플랫폼이 먼저 끊으면 「실패」 글이 안 나옴
- 3: DB 오류가 「막힘」으로 시작하면 18행이 그 글만 돌려줘 95행의 「n개 저장됨」과 손 입력 안내가 버려짐
- 2·4·5·6·7: 옵션·표시·지시·상한이 없음

## 고치기(TDD: 시험 먼저)
RED(고치기 전 코드에 시험 7개 더함, `npx vitest run tests/unit/draft.test.ts`):
```
     × 문항이 8개 와도 앞의 5개만 돌려줌 4ms
     × 요청에 require_parameters와 max_tokens를 넣음 1ms
     × 근거 문장은 문장부호까지 그대로 복사하고, 문항은 최대 3개라고 지시함 2ms
     × 시간 초과는 배포 함수 제한(60초)보다 짧음 1ms
     × 자료가 2만 자를 넘으면 부르지 않고 예외, 2만 자는 부름 0ms
     × AI 실패 글은 DB가 「막힘」을 줘도 「실패」로 시작하고 저장 개수와 손 입력 안내를 담음 0ms
     × lib/ai/draft.ts는 server-only로 표시됨(브라우저 코드에서 가져오면 빌드가 막음) 1ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 7 ⎯⎯⎯⎯⎯⎯⎯
      Tests  7 failed | 11 passed (18)
```
- 「시간이 넘으면 「시간 초과」 예외」 시험은 고치기 전에도 통과(이미 되던 동작을 지키는 시험)

고친 것:
- 시간 초과: `AI_TIMEOUT_MS` 60초 → 45초, 대회 화면(`app/contests/[id]/page.tsx`)에 `export const maxDuration = 60`(Next 16 문서: 서버 액션의 실행 시간은 페이지의 maxDuration을 따름. Context7로 확인)
- 요청 옵션: `provider: { require_parameters: true }`, `max_tokens: 2000`
- 손 입력 안내: `aiFailMessage(까닭, 저장 개수)`가 언제나 「실패:」로 시작하고 「문항 넣기」 칸을 안내. AI 저장이 DB에서 막혀도 같은 형식
- server-only: `lib/ai/draft.ts` 첫 import. 시험(Vitest)에서는 `vitest.config.ts` 별칭으로 빈 모듈(`tests/server-only-stub.ts`)을 씀. 앱 빌드에서는 Next가 `server-only`를 자체 모듈(`next/dist/compiled/server-only`)로 이어 줌(`node_modules/next/dist/build/create-compiler-aliases.js` 250~258행 확인, 과제 9의 `lib/supabase/server.ts`도 같은 방식)
- 근거 복사 지시: AI 연동 검토의 제안 문장을 그대로 반영(문장부호까지 그대로, 다시 확인, 정답은 근거 문장만으로, 최대 3개·없으면 적게, 최상급은 낱말 일부도 해당, 선택지 비지 않게)
- 상한: 자료 2만 자 넘으면 AI를 부르지 않고 실패 글, 모델이 많이 돌려줘도 5개까지만 저장(판단 근거는 위 절)

GREEN: draft 시험 18/18, 전체 `npm test` 42/42, tsc 0, eslint 0, `npm run build` 성공(maxDuration과 cacheComponents 함께 빌드됨), `.next/static`에서 `OPENROUTER`·`openrouter.ai`·`sb_secret`·`require_parameters` 검색 결과 없음

## 다. 고친 증거
- 고친 커밋: `39e019f` `fix: AI 초안 검토 지적 고침(…)`(태그 `QUIZ_12_02`는 다음 기록 커밋에 붙음)
- 같은 탭에서 같은 스크립트를 고친 뒤 작업 폴더로 다시 실행(커밋 전이라 `git status`에 바뀐 파일이 보임)
- 첫 실행은 `Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'server-only' imported from …\lib\ai\draft.ts`로 멈춤: 맨 node는 Next의 `server-only` 별칭을 모르기 때문(앱 문제 아님). 스크립트에 Next와 같은 연결(`registerHooks`)을 넣고 다시 실행함
```
PS C:\Users\shinh\Study_07> git log -1 --oneline; git status --short; node --no-warnings docs/evidence/raw/E21-evidence-ai-draft.mjs
366d0b7 (HEAD -> feat/quiz-app, tag: QUIZ_12_01) docs: 과제 12 검토 결과(보안 리뷰 4, AI 연동 검토 1), 확인 순서, 영어
재발 증거(E20)
 M app/actions/questions.ts
 M app/contests/[id]/page.tsx
 M lib/ai/draft.ts
 M tests/unit/draft.test.ts
 M vitest.config.ts
?? docs/evidence/raw/E21-ai-draft-review-fix.md
?? docs/evidence/raw/E21-evidence-ai-draft.mjs
?? tests/server-only-stub.ts
--- 1. 시간 초과(배포 함수 제한과 비교), 페이지 maxDuration
20: export const AI_TIMEOUT_MS = 45_000;
page maxDuration: 11: export const maxDuration = 60;
--- 2. 요청 옵션: require_parameters, max_tokens
provider = {"require_parameters":true} / max_tokens = 2000
--- 3. AI 초안 저장이 막힐 때 결과 글(app/actions/questions.ts)
19:   return { ok: false, result: message?.startsWith('막힘') ? message : `실패: ${fallback}` };
93:       return { ok: false, result: aiFailMessage(`AI 초안을 저장하지 못함, ${error.message}`, count) };
--- 4. server-only 표시(lib/ai/draft.ts)
5: // 고침 2026-12-11 KST(AI 연동 검토 1, 보안 리뷰 4, E21): server-only, 시간 초과 45초, require_parameters·max_tokens,
7: import 'server-only';
--- 5. 근거 복사 지시(프롬프트)
78:   '1. evidence에는 자료에 있는 문장 하나를 글자 하나, 문장부호 하나 바꾸지 말고 자료에서 그대로 복사해 넣는다. 요약·번역·말줄임·두 문장 잇기·표현 바꾸기를 하지 않는다. 내보내기 전에 evidence가 자료에 그대로 있는지 다시 확인한다.',
--- 6. 자료 길이 상한: 3만 자 자료로 부름
막힘: AI 초안은 자료 2만 자까지만 만듦 / AI 호출 횟수 + 0
--- 7. 초안 개수 상한: 모델이 8개를 돌려줄 때
저장할 초안 수 = 5
```
읽는 법:
- 3: 19행은 다른 출제자 기능이 쓰는 원래 함수(그대로). AI 저장 실패는 93행의 `aiFailMessage`로 바뀌어 「실패」·저장 개수·손 입력 안내가 남음(시험 「AI 실패 글은 …」)
- 5: 첫 줄(「최대 3개」)은 스크립트의 찾기 식(`문항 .*개`)에 걸리지 않아 안 보임. 시험 「…최대 3개라고 지시함」이 확인
- 6의 「막힘:」은 스크립트가 예외에 붙인 말. 화면에는 `aiFailMessage`로 「실패: AI 초안은 자료 2만 자까지만 만듦. 아래 「문항 넣기」 칸에 손으로 넣어 주세요」가 나감
- 화면 확인(로그인한 출제자로 키 없을 때·있을 때)은 사용자 확인 목록 `docs/checks/task12-user-check.md`(클로드는 비밀번호를 넣을 수 없음)
