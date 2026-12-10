<!-- 작성: 2026-12-11 03:08 KST -->
# E28 출제자 응시 목록의 이탈 횟수와 외부인 순위표(과제 13-2·13-5)

## 출제자(한나(출제자), 시험용 대회2 소유) — 앱 안 브라우저, 사용자가 로그인, 클로드가 조작
- 대회 화면 표지: `["leaderboard-link","build-sha","submitter"]`, 링크 「응시 목록」
- `/contests/211042b2-…/attempts` 행(원문):
```
응시자1 | 2026-12-11 02:43 | 2026-12-11 02:44 | 제출 | 2
응시자2 | 2026-12-11 02:56 | 2026-12-11 03:02 | 지각 | 0
응시자3 | 2026-12-11 03:05 | 2026-12-11 03:05 | 제출 | 1
```
- `leave-count` 값: `["2","0","1"]` = 응시 화면 안내 문구의 횟수와 DB `leave_count`(2, 0, 1)와 같음(캡처 `img/E28-1-setter-leave-count.jpg`)

## 외부인(로그인 없음, curl, 쿠키 없음)
```
== /  HTTP 200  표지: build-sha, contest-link×2, login-email, login-github, login-password, login-submit, submitter
== /contests/211042b2-…  HTTP 200  표지: build-sha, leaderboard-link, submitter
== /contests/211042b2-…/leaderboard  HTTP 200  표지: leaderboard-row×2, rank·name·score·elapsed×2
   "rank">1 "name">응시자3 "score">5 "elapsed">9 "rank">2 "name">응시자1 "score">4 "elapsed">33
```
- 외부인 대회 화면에는 응시 단추가 없고 순위표 링크만 있음, 순위표 칸은 숫자만

## 한계(솔직히 적음)
- 13-2의 「다른 탭으로 갔다 옴」은 실제 탭 전환이 아니라 `visibilitychange`(hidden)와 `blur` 이벤트를 JS로 보내 시험함(E26). 응시자3의 1번은 사용자가 브라우저 칸을 눌러 생긴 실제 포커스 변화로 보임. 실제 탭 전환은 과제 14 배포 앱 Playwright 시험에서 다시 확인
