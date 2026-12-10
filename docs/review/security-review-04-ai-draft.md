<!-- 작성: 2026-12-11 00:55 KST -->
# 보안 리뷰 4: 과제 12 AI 초안(커밋 전 변경)

- 리뷰어: security-reviewer 서브에이전트(읽기만 함). 부른 때: 2026-12-11 00:55 KST 무렵
- 대상: `lib/ai/draft.ts`(새 파일), `app/actions/questions.ts`(aiDraft, insertQuestion), `app/contests/[id]/SetterPanel.tsx`
- 아래는 리뷰어 보고의 요지(원문 문장을 줄여 옮김). 처리는 사용자 결정 뒤 적음

## 결론
치명·높음 없음. 리뷰 2 지적 5번(origin='ai')은 서버 액션 쪽은 막혔으나 DB 함수가 브라우저에 열려 있어 완전히 막히지는 않음

## 보통
1. **origin='ai'를 DB 함수로 직접 고를 길이 남음**: `qz_save_question`의 `p_origin`(007_review_fixes.sql 94~127행)을 authenticated가 부를 수 있음(004 117~118행 권한 유지). 출제자가 콘솔에서 공개 키로 rpc를 부르면 자기 시작 전 대회에 origin='ai' 문항을 넣음. 본인 데이터에만 영향이라 보안 경계는 아님(리뷰 2의 「낮음(참고)」와 같은 성격). questions.ts 4·40행 주석 「서버가 정함」은 DB까지 보면 과장. 고칠 방법: 새 마이그레이션으로 p_origin 제거(그러면 AI 표시는 다른 길 필요), 또는 「경계 아님」으로 재확인하고 주석만 사실대로. 사용자가 정할 일
2. **AI 비용 한도 없음**: 출제자가 자기 대회에서 aiDraft를 반복 호출 가능. 호출 횟수, 자료 길이(최대 서버 액션 본문 1MB), max_tokens, 대회당 문항 수에 한도 없음. 고칠 방법: 자료 길이 제한(예: 2만 자), max_tokens. 선택: 대회당 AI 초안 수 상한

## 낮음
3. `lib/ai/draft.ts`에 `import 'server-only'` 없음. 지금 새는 길은 없음(키는 questions.ts에서만 읽음). 나중의 실수를 막는 장치로 넣기 권함
4. parseDraft가 문항 개수·글자 수 상한을 보지 않음. 고칠 방법: 개수 자르기(예: 5개), 글자 수 상한

## 확인해서 문제 없음
- 키 유출 길 없음: 호출은 서버 액션 안, 키는 Authorization 헤더로만, 오류 문구는 고정 문장과 HTTP 상태 번호뿐, NEXT_PUBLIC_ OpenRouter 변수 없음, 'use client' 파일은 키를 읽지 않음
- 서버 액션: insertQuestion은 내보내지 않아 서버 액션이 아님. 내보낸 saveQuestion은 'manual' 고정
- 남의 대회·시작한 대회: aiDraft가 qz_save_source를 먼저 부르고, 이 함수가 auth.uid()·내 대회·시작 전을 DB 시각으로 확인. 문항 저장도 같은 검사
- 비로그인·응시자는 자료 저장에서 막혀 OpenRouter를 부르지 않음(단 역할을 자기가 고를 수 있으면 누구나 출제자가 됨: 범위 밖이라 미확인)
- 모델 응답: RPC 바인딩으로 저장, 화면은 React 텍스트로 출력(dangerouslySetInnerHTML 없음), approved=false 초안으로만 저장, 승인 때 DB가 네 조건을 다시 검사

## 선택(범위 밖)
- 서버 액션 인자 런타임 검사(리뷰 2의 4번에서 받아들이지 않기로 함), OpenRouter 대시보드 키별 월 한도

## 처리(사용자 결정 2026-12-11, E21)
- 2번 비용 한도: 자료 2만 자·초안 5개 상한 적용(공고에 정한 값이 없음을 다시 확인한 뒤). max_tokens 2000. 호출 횟수 제한은 하지 않음
- 3번 server-only: 적용
- 4번 개수 상한: 5개 적용. 글자 수 상한은 하지 않음(max_tokens가 응답 길이를 묶음)
- 1번 DB 함수로 origin='ai': 받아들이지 않음(본인 데이터, 마이그레이션 필요로 범위 넓힘). 주석을 사실대로 고침(`app/actions/questions.ts` 4~5행)
- 선택 제안: 받아들이지 않음
