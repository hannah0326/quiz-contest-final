<!-- 작성: 2026-12-12 01:40 KST -->
# E35 과제 14-4 배포 앱 표지 점검(공고 2.6.11항)

- 배포: https://quiz-contest-final-swart.vercel.app, build-sha `fddc027`
- 점검 코드: `scripts/testid-check.js`. 12/4판 PDF 2.6.11항 코드와 표지 목록 45개·계산 방식이 글자 그대로 같음(pdftotext로 꺼낸 영문 부분을 MD와 비교, 한글 문구는 PDF 글자층에서 꺼내지지 않아 MD를 씀). 콘솔 출력 대신 값을 돌려주게만 바꿈
- 실행: Playwright MCP `browser_run_code_unsafe`로 화면마다 열고 networkidle 뒤 실행
- 시험 계정 표시 이름: 실제 이름이 들어간 「한나(출제자)」를 「테스트출제자」로 바꿈(사용자 지시, Supabase MCP `execute_sql` update 1행, 채점용 5개 계정은 그대로)

## 출제자(테스트출제자)
| 화면 | ① 공고 표지 | ② 공고에 없는 이름 |
|---|---|---|
| / | 5개: logout, contest-new, contest-link, build-sha, submitter | 없음 |
| /contests/new | 6개: contest-title, contest-starts, contest-ends, contest-save, build-sha, submitter | 없음 |
| /contests/대회1(시작 전, 내 대회) | 17개: question-body, question-choice-1~4, question-correct, question-save, source-text, source-save, ai-draft, question-criterion, question-evidence, question-evidence-source, question-approve, leaderboard-link, build-sha, submitter | 1개: question-unapprove |
| /contests/대회4(끝남, 내 대회) | 3개: leaderboard-link, build-sha, submitter | 없음 |
| /contests/대회4/attempts | 3개: leave-count, build-sha, submitter | 없음 |
| /contests/대회2/leaderboard | 7개: leaderboard-row, rank, name, score, elapsed, build-sha, submitter | 없음 |

- `question-unapprove`: 승인 취소 단추. 12/4판 PDF 7쪽 2.6.5항 「승인 취소 단추를 두면 다른 표지를 붙임」에 따른 것이라 오타가 아님(`img/E35-1-notice-pdf-p7-unapprove.png`, 과제 11 E18과 같은 판단). PLAN 14-4의 「② 줄이 없음」은 이 예외를 빠뜨린 표현임

## 외부인(로그인 안 함, Playwright 별도 탭)
| 화면 | 간 곳 | ① | ② |
|---|---|---|---|
| / | / | 7개: login-email, login-password, login-submit, login-github, contest-link, build-sha, submitter | 없음 |
| /login | /login | 6개: login-email~github, build-sha, submitter | 없음 |
| /contests/대회1 | 그대로 | 3개: leaderboard-link, build-sha, submitter | 없음 |
| /contests/대회2/leaderboard | 그대로 | 7개 | 없음 |
| /contests/new | /login | 6개 | 없음 |
| /contests/대회4/attempts | 그대로, result 「실패: 응시 목록을 읽지 못함」 | 3개: result, build-sha, submitter | 없음 |
| /contests/대회3/my | /login | 6개 | 없음 |

## 발견(사용자에게 알림, 고치지 않음)
- 외부인이 응시 목록 주소를 열면 「막힘」이 아니라 「실패」가 나옴. 원인: `qz_attempt_list` 실행 권한이 anon에 없음(has_function_privilege anon false, authenticated true) → 권한 오류 → `app/contests/[id]/attempts/page.tsx:16`이 「막힘」으로 시작하지 않는 오류를 「실패」로 바꿈. DB가 막고 있어 보안 문제는 아님. 공고 2.6.6항에서 「실패」는 AI 초안 실패의 결과임

## 응시자(응시자1, 사용자가 Playwright 별도 탭에서 로그인)
| 화면 | 간 곳·result | ① | ② |
|---|---|---|---|
| / | / | 4개: logout, contest-link, build-sha, submitter | 없음 |
| /contests/대회1(시작 전) | 그대로 | 4개: start-attempt, leaderboard-link, build-sha, submitter | 없음 |
| /contests/대회4(끝남, 응시함) | 그대로 | 4개: my-answers-link, leaderboard-link, build-sha, submitter | 없음 |
| /contests/대회4/attempt | result 「지각: 이 응시는 제한 시간(5분) 뒤에 내서 지각으로 기록됨(0점)」 | 4개: result, my-answers-link, build-sha, submitter | 없음 |
| /contests/대회4/my | 그대로 | 8개: my-answers, my-score, my-answer-row, my-choice, correct-choice, leaderboard-link, build-sha, submitter | 없음 |
| /contests/대회3/my | 그대로 | 8개(위와 같음) | 없음 |
| /contests/대회2/leaderboard | 그대로 | 7개 | 없음 |
| /contests/new | result 「막힘: 출제자만 대회를 열 수 있음」 | 3개: result, build-sha, submitter | 없음 |
| /contests/대회4/attempts | result 「막힘: 대회를 연 출제자만 응시 목록을 볼 수 있음」 | 3개 | 없음 |
| /onboarding | / (역할 있음) | 4개 | 없음 |

- 진행 중인 대회가 없어 응시 중 화면(attempt-question, answer-choice, submit-answers)은 이번에 점검하지 못함(과제 13에서 로컬로 확인)
- 캡처: `img/E35-2-player-my-deployed.png`(내 답안, 2차 디자인)

## 합계
- 23개 화면 실행. ② 줄은 대회1 출제자 화면의 `question-unapprove`(공고 2.6.5항이 요구한 다른 표지) 말고 모두 「없음」
