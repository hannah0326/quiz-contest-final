<!-- 작성: 2026-12-10 14:53 KST -->
# 서브에이전트·스킬·커스텀 명령어 활용 기록

공고 3.3절 3번(보고서에 적을 것: 구별 원칙, 각각에 맡긴 일, 지적을 받아들였는지와 근거)을 위한 기록입니다.

## 구별 원칙 (강의 7.1.2항)

| 구분 | 실행 위치 | 이 과제에서 맡기는 일 |
|---|---|---|
| 서브에이전트(`.claude/agents/`) | 본 대화와 분리된 자기 대화 공간. 결과 요약만 돌려줌 | 맥락을 분리해야 하는 일. 특히 **만든 쪽이 놓치기 쉬운 검토**를 만든 대화와 떨어진 곳에서 하게 함 |
| 스킬(`.claude/skills/`) | 본 대화 안 | 같은 절차를 되풀이하는 일. 지금 대화의 맥락(방금 적용한 마이그레이션 등)을 그대로 씀 |
| 커스텀 명령어(`.claude/commands/`) | 본 대화 안. 사용자가 `/이름`으로 부름 | 과제마다 같은 형식으로 쓰는 보고 |

## 파일

| 파일 | 종류 | 도구 | 모델 | 출처 |
|---|---|---|---|---|
| `product-manager.md` | 서브에이전트 | Read, Grep, Glob, Write, Edit | sonnet | 강의 7.3.2.2목에서 만든 팀을 7.5.2.2목 방식으로 복사 |
| `backend-developer.md` | 서브에이전트 | Read, Grep, Glob, Edit, Write, Bash | sonnet | 위와 같음 |
| `frontend-developer.md` | 서브에이전트 | Read, Grep, Glob, Edit, Write, Bash | sonnet | 위와 같음 |
| `ai-integration-specialist.md` | 서브에이전트 | Read, Grep, Glob, Edit, Write, Bash | sonnet | 위와 같음 |
| `qa-engineer.md` | 서브에이전트 | Read, Grep, Glob, Bash(파일 수정 도구 없음) | haiku | 위와 같음 |
| `security-reviewer.md` | 서브에이전트(읽기 전용) | Read, Grep, Glob | sonnet | 강의 7.2.4.2목 code-reviewer 방식으로 새로 만듦 |
| `skills/db-test/SKILL.md` | 스킬 | (본 대화의 도구) | — | 과제 3~8에서 손으로 반복한 DB 시험 절차 |
| `commands/task-report.md` | 커스텀 명령어 | (본 대화의 도구) | — | 과제마다 쓰는 5항목 보고 |

복사할 때 바꾼 것: 원본 5개에는 frontmatter의 `tools` 칸이 없어 모든 도구를 물려받았음. 강의 7.3.2.2목 교수 시연처럼 역할에 맞게 도구를 줄임(문서 담당 product-manager는 명령 실행 없음, 고칠 점을 알리는 qa-engineer는 파일 수정 없음). 본문은 원본 그대로임.

## 활용 기록

| 날짜(KST) | 누구에게(종류) | 맡긴 일 | 결과 파일 | 지적 | 받아들였는지와 근거 |
|---|---|---|---|---|---|
| 2026-12-10 15:05 | security-reviewer(서브에이전트) | `supabase/migrations` 001~006b 전체 보안 검토. 만든 대화와 맥락을 분리해 만든 쪽이 놓친 곳을 찾게 함 | `docs/review/security-review-01-migrations.md` | 보통 1(응시 잠금 트리거가 관리자 경로의 점수 조작·INSERT·DELETE를 막지 않음), 낮음 5 | 1·2번은 본 대화가 실제 DB에서 확인함. 사용자 결정: 1~4번 고침, 5·6번은 근거를 적고 받아들이지 않음(리뷰 파일 끝) |
