<!-- 작성: 2026-12-12 03:24 KST -->
# E40 응시·내 답안·순위표 화면에 `<main>`이 겹친 클로드 오류와 남은 결정 3개 처리

## 가. 사용자 결정(03:22, 원문 요약)
- `<main>` 겹침: 「기존의 기능이나 디자인에 영향이 없게 수정」
- 보안 검토 6의 4·5번(점검 코드의 데이터 바꾸는 요청 경고·`confirm()`, 뚫렸을 때 본문 찍지 않기): 수용
- 보안 검토 6의 6번(적용한 마이그레이션 009 주석 행 번호 37~39 → 37~40): 미수용. 적용한 마이그레이션 파일은 그대로 둠
- 유출된 비밀번호 막기(Supabase 보안 점검 경고): Pro 이상 요금제에서만 제공되어 켜지 않음. 경고는 남겨 둠(앱 접근 제한·공정성 규칙과 관계없음)

## 나. 틀린 코드(고치기 전)
- 07b574f(과제 13 응시자 화면, 2026-12-11 02:48)에서 세 화면의 맨 바깥을 `<main>`으로 둠. 그런데 모든 화면을 감싸는 `app/layout.tsx`가 이미 `<main className="site-main">`이라 `<main>` 안에 `<main>`이 생김(HTML 규칙상 보이는 main은 하나, 화면 읽기 프로그램이 본문을 두 번 안내할 수 있음)
```
app/layout.tsx:29:        <main className="site-main">{children}</main>
app/contests/[id]/attempt/page.tsx:76:    <main>
app/contests/[id]/leaderboard/page.tsx:54:    <main>
app/contests/[id]/my/page.tsx:68:    <main>
```
- 배포 앱(bae5c31, Playwright 첫 탭 응시자1, 03:23, 폭 1000):
```
attempt: main 2개, 겹침 1, sha bae5c31        (대회6 응시 화면)
my: main 2개, 겹침 1, sha bae5c31             (대회5 내 답안)
leaderboard: main 2개, 겹침 1, sha bae5c31    (대회2 순위표)
```
- 고치기 전 화면: `img/E40-before-attempt.png`, `img/E40-before-my.png`, `img/E40-before-leaderboard.png`(고친 뒤 같은 화면과 픽셀 비교용)
- 디자인 영향 검토: `app/globals.css`는 `main` 태그를 고르지 않고 `.site-main`과 `.site-main > form`만 씀. 안쪽 `<main>`을 `<div>`로 바꾸면 겹 구조(부모-자식 관계)가 그대로라 `.site-main > form`에 걸리는 요소도 바뀌지 않음
- 발견: E38(02:5x) Playwright `locator('main')`이 2개라 strict mode 오류

## 다. 고침(03:25~03:40)
- 시험 먼저: `tests/unit/landmark.test.ts`(layout에만 main 1개, 다른 tsx에는 없음) → 세 파일을 잡아 1개 실패(RED)
- 고침 e2213d2: 세 화면의 맨 바깥 main 태그를 div로. vitest 76/76, tsc·lint 0, 빌드 성공
  - 처음 단 고침 주석에 `<main>` 글자가 있어 이 시험이 주석을 잡고 다시 실패함. 시험은 그대로 두고 주석 문구를 「main 태그」로 바꿈
- 보안 검토 4·5번 고침 9ed2415: 두 점검 코드 맨 위 경고와 실행 전 `confirm()`, `show()`는 배열이면 행 수·열 이름, 객체면 키 이름, 그 밖은 형태만 찍음. node로 표본 6가지(정답 값이 든 배열·객체·글 포함)를 넣어 값이 찍히지 않음 확인
```
200 1행 열: id,correct_choice,body
200 0행
400 P0001 막힘: x
200 키: id,secret
204 본문 없음
200 string
```
- 디자인 비교: 로컬 앱(앱 안 브라우저)에서 고치기 전·후 요소 위치를 재려 했으나, 창이 뒤에 숨어 있어 세 화면 모두 「불러오는 중」 상태로 재져 비교로 쓸 수 없음. 배포 뒤 `img/E40-before-*`와 같은 조건으로 다시 찍어 비교함
- push: 클로드가 커밋과 push를 한 명령으로 보냈다가 자동 권한 검사에 막혀 커밋도 되지 않음. 커밋만 다시 함. push는 사용자 승인을 기다림
- push: 사용자 승인(「푸시해」)으로 03:31 push, 03:32:33 배포 앱 build-sha 5a5180c 확인

## 라. 배포 확인(Playwright 첫 탭 응시자1, 폭 1000, 고치기 전과 같은 조건)
```
attempt: main 1개, 겹침 0, sha 5a5180c, 표지 attempt-question,answer-choice,submit-answers,build-sha,submitter
my: main 1개, 겹침 0, sha 5a5180c, 표지 my-answers,my-score,my-answer-row,my-choice,correct-choice,leaderboard-link,build-sha,submitter
leaderboard: main 1개, 겹침 0, sha 5a5180c, 표지 leaderboard-row,rank,name,score,elapsed,build-sha,submitter
```
- 픽셀 비교(`img/E40-before-*` ↔ `img/E40-after-*`, 화면 크기 같음)
```
attempt     다른 줄 묶음 [188~199], [1721~1732]   다른 픽셀 712
my          다른 줄 묶음 [981~992]                다른 픽셀 645
leaderboard 다른 줄 묶음 [435~446]                다른 픽셀 645
```
- 다른 곳만 잘라 모은 그림 `img/E40-diff-only.png`: (1) 아래 빌드 번호 bae5c31 → 5a5180c, (2) 응시 화면 이탈 횟수 5 → 7(사이에 클로드가 로컬·배포에서 다른 주소로 갔다가 응시 화면으로 돌아와 설계대로 세짐). 그 밖의 배치·크기·색은 픽셀까지 같음 → 기능·디자인 영향 없음

