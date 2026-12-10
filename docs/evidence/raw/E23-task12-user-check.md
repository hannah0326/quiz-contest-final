<!-- 작성: 2026-12-11 01:29 KST -->
# E23 과제 12 사용자 확인(12-3 키 없음, 12-4 키 있음)과 AI 초안에 승인 규칙이 걸린 장면

- 앱 판: 작업 폴더 `8d923ad`(그 뒤로 바뀐 파일은 문서뿐, 코드는 고친 커밋 `39e019f`와 같음)
- 확인한 사람: 사용자(로컬 http://localhost:3000, 출제자 시험 계정 「한나(출제자)」, 「시험용 대회1」). 캡처는 사용자가 찍고 클로드가 `img/`로 옮김(inbox 파일과 대화 첨부를 md5로 대조해 같은 파일임을 확인)
- 앞 단계: 승인된 「사과의 색은?」을 승인 취소(E22)

## 12-3 키 없음
- 사용자가 `.env`의 `OPENROUTER_API_KEY` 줄 앞에 `#`를 붙이고 「AI 초안 만들기」
- 결과 칸(빨강): 「실패: AI 키가 설정되지 않음. 아래 「문항 넣기」 칸에 손으로 넣어 주세요」. 새 카드 없음, 자료 칸 글 남음, 「지금 0개」
- 캡처: `img/20261211-0122_E23-1-no-key-fail.png`

## 12-4 키 있음
- `#`를 지우고 F5 → 자료 칸 글 남음 → 「AI 초안 만들기」, 약 9초(사용자 측정)
- 결과 칸(파랑): 「저장: AI 초안 3개를 만듦. 아래 초안 카드에서 확인하고 승인함」. 카드 3개(「초안 · AI 초안」, 근거와 출처 표시)
- 캡처: `img/20261211-0125_E23-2-ai-drafts-made-a.png`, `img/20261211-0125_E23-3-ai-drafts-made-b.png`

## 승인 규칙이 AI 초안에도 걸림
- 「목성은 태양계에서 어떤 행성인가?」(선택지에 「가장」) 승인 → 「막힘: 최상급 표현이 있는 문항은 판단 기준을 채워야 함」. AI가 프롬프트 규칙 3(최상급이면 criterion)을 지키지 않았고, 앱(DB)이 막음. 공고 2.5절 3번 「AI가 만든 문항에는 결함이 흔함」의 실제 예. 초안 품질은 채점 대상이 아니므로(2.5절 5번) 고치지 않음
- 「목성의 지름은 얼마인가?」, 「화성은 태양에서 몇 번째 행성인가?」 승인 → 「승인: 문항을 승인함」, 「승인됨 · AI 초안」
- 캡처: `img/20261211-0126_E23-4-superlative-blocked.png`, `img/20261211-0127_E23-5-ai-draft-approved.png`

## DB 확인(클로드, Supabase MCP execute_sql, 읽기만)
```
select left(q.body, 30) as body, q.origin, q.approved, coalesce(q.criterion,'') = '' as criterion_empty, left(q.evidence, 30) as evidence, q.evidence_source, to_char(q.created_at at time zone 'Asia/Seoul','HH24:MI:SS') as created_kst
from qz_questions q join qz_contests c on c.id = q.contest_id
where c.title = '시험용 대회1' order by q.created_at;
```
| body | origin | approved | criterion_empty | evidence | evidence_source | created_kst |
|---|---|---|---|---|---|---|
| 사과의 색은? | manual | false | true | 사과는 빨갛다. | 시험 자료 | 17:38:18 |
| 포도의 색은? | manual | false | true | 포도는 보라색이다. | 시험 자료 | 17:39:20 |
| 목성은 태양계에서 어떤 행성인가? | ai | false | true | 목성은 태양계에서 가장 큰 행성이다. | 천문 교과서 3장. | 01:24:26 |
| 목성의 지름은 얼마인가? | ai | true | true | 목성의 지름은 약 14만 2984킬로미터다. | 천문 교과서 3장. | 01:24:26 |
| 화성은 태양에서 몇 번째 행성인가? | ai | true | true | 화성은 태양에서 네 번째 행성이다. | 천문 교과서 3장. | 01:24:27 |

- AI 초안 3개는 `origin='ai'`(서버 액션이 정함), 근거 문장 3개 모두 자료와 글자가 같음(고친 프롬프트의 근거 복사 지시가 지켜짐)
- 시험 데이터: 12/15 09시 전 정리 대상(지우기 전에 사용자에게 물음)
