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

## 다. 고친 커밋과 결과는 아래에 더함
