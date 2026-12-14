<!-- 작성: 2026-12-14 20:21 KST -->

# E52 마감 전 필수 검증(E51 뒤, 클로드가 실행)

- 세션: 「기말 과제 공고 비교 분석」(local_62b453d7, 대화 기록 파일 5ce24513-a7d2-4516-a4a3-834fe7f56cfd.jsonl), 2026-12-14 20:11~20:20 KST
- 실행 때 커밋: HEAD `a3b7907`(커밋하지 않은 문서 수정 7개와 E51 파일, `report/`가 작업 폴더에 있음. 앱 코드·DB 정의는 바뀌지 않음). 배포 화면 build-sha `a3b7907`
- 누가: **클로드가 실행한 검증**. 사용자가 직접 한 검증이 아님. 채점용 계정 로그인, 깃허브 로그인 완료 뒤 복귀, 로그인한 출제자·응시자 기능은 이번에 확인하지 않음(사용자 확인 몫)
- DB: pgTAP은 모두 `begin … rollback` 안에서 실행. 실행 뒤 시험용 사용자·대회·임시 테이블이 남지 않은 것을 확인함(아래 2절). 기존 대회·문항·응시 데이터는 바꾸지 않음
- 이전 결과(E43, 2026-12-13 00:07 pgTAP 207/207 등)와 따로 적음. 아래는 모두 이번 실행 결과임

## 1. 단위 시험·형식 검사·빌드(20:11:12~20:11:43, 백그라운드 명령 하나)

명령: `npx vitest run` → `npx tsc --noEmit` → `npx eslint .` → `npm run build` → `.next/static`에서 `sb_secret_|OPENROUTER_API_KEY|sk-or-v1-` 검색

```
vitest 종료 코드 0
 Test Files  11 passed (11)
      Tests  93 passed (93)
tsc 종료 코드 0 (출력 0줄)
eslint 종료 코드 0 (출력 0줄)
build 종료 코드 0 (Next.js 16.5.1)
번들 비밀 검색: 0개 파일
```

## 2. DB 시험 pgTAP(Supabase MCP `execute_sql`, 스킬 `db-test` 절차)

`_fixtures.sql`(주석 줄 뺌) + 시험 파일 본문. 01~04는 스킬 절차대로 `plan(94)` 하나로 묶고, 05~10은 하나씩 실행

| 시험 | 결과 |
|---|---|
| 01~04 묶음 | 94/94 |
| 05_attempts | 37/37 |
| 06_results | 27/27 |
| 07_review_fixes | 13/13 |
| 08_server_time | 5/5 |
| 09_anon_contest_columns | 6/6 |
| 10_blank_and_length | 25/25 |
| 합계 | **207/207** |

- 일곱 번 모두 결과가 `ok 1`부터 계획 수까지의 `ok` 줄뿐이고 `not ok`와 `# Looks like you failed`가 없음. 오류로 멈춘 실행 없음. TAP 원문 전체는 위 대화 기록 파일의 해당 도구 결과에 있음
- 실행 뒤 확인(20:16:14 KST): `@example.test` 사용자 0, 시험용 id 대회 0, `qz_tmp_auto_rls` 없음, 대회 9·문항 44·응시 12·프로필 7

## 3. 지금 DB와 `db/schema.sql` 대조(읽기만)

DB 시스템 카탈로그를 읽고, 파일에서 같은 항목을 꺼내 견줌

```
함수 본문(pg_get_functiondef의 md5): DB 32 / 파일 32 / 같음 32, 다름 0
함수 실행 권한(authenticated·anon): 같음 32, 다름 0; 파일의 revoke all 줄 32
트리거(pg_get_triggerdef의 md5): DB 7 / 같음 7
정책: DB 6개 이름 = 파일 6개 이름
테이블 권한: DB는 6개 테이블 모두 authenticated=r(쓰기 없음), RLS 켜짐 / 파일 grant select … to authenticated 6줄
anon 열 권한: DB qz_contests의 ends_at·id·starts_at·title SELECT / 파일 grant select (ends_at, id, starts_at, title) … to anon
제약·인덱스: DB의 이름 15개(글자 수·선택지·역할 제약, 인덱스) 모두 파일에 있음
적용된 마이그레이션: DB 12개(001_tables ~ 010_blank_and_length) = supabase/migrations 파일 12개
```

- 한계: 정책은 이름만, 제약·인덱스·열은 이름만 견줌(본문 대조는 E43에서 한 것이 마지막). 함수·트리거·권한은 내용까지 견줌

## 4. 로그인하지 않은 화면 시험(Playwright MCP, 새 브라우저 문맥이라 로그인 정보 없음)

### 4.1 표지 점검(`scripts/testid-check.js`와 같은 목록, 20:17:39·20:18:04 KST)

```
[첫 화면] / ① 공고 표지 7개: login-email, login-password, login-submit, login-github, contest-link, build-sha, submitter / ② 공고에 없는 이름 0개
[대회 화면] /contests/b8ea0a4e-… ① 7개: login-email, login-password, login-submit, login-github, contest-link, build-sha, submitter / ② 0개
  출제자 표지(source-text, question-body, ai-draft, question-approve, start-attempt) 수: 0,0,0,0,0
[순위표] /contests/b8ea0a4e-…/leaderboard ① 8개: …, leaderboard-link, build-sha, submitter / ② 0개
[로그인 화면] /login ① 6개: login-email, login-password, login-submit, login-github, build-sha, submitter / ② 0개
build-sha: a3b7907, submitter 1개, logout 0개
```

### 4.2 S01 깃허브 로그인 단추(20:17:39 KST)

`login-github`를 누른 뒤 브라우저가 보낸 요청을 github.com 앞에서 끊음(계정 정보는 넣지 않음)

```
S01 login-github 누른 뒤 요청 주소: https://github.com/login/oauth/authorize / redirect_uri 호스트: ndzijxrtunzbfhkfjatd.supabase.co
```

- 인증 화면으로 가는 데까지만 확인함. 인증 뒤 배포 주소로 돌아오는지는 확인하지 않음(사용자 확인 몫)

### 4.3 S13·S14 외부인 순위표(20:19:55 KST)

첫 화면 → `contest-link` → `leaderboard-link`를 눌러 9개 대회 모두 확인. 화면 행 수를 DB `qz_leaderboard` 행 수와 견줌

```
대회2: 화면 2행(DB 2) [1/5/9 2/4/33] 숫자만=true @=false logout=0
대회3: 화면 1행(DB 1) [1/4/24] 숫자만=true @=false logout=0
대회5: 화면 1행(DB 1) [1/4/32] 숫자만=true @=false logout=0
대회7: 화면 1행(DB 1) [1/6/4] 숫자만=true @=false logout=0
대회8: 화면 1행(DB 1) [1/0/85] 숫자만=true @=false logout=0
대회9: 화면 2행(DB 2) [1/5/92 2/2/12] 숫자만=true @=false logout=0
대회4: 화면 0행(DB 0) [] 숫자만=true @=false logout=0
대회6: 화면 0행(DB 0) [] 숫자만=true @=false logout=0
대회10: 화면 0행(DB 0) [] 숫자만=true @=false logout=0
```

- 괄호 안은 rank/score/elapsed. 이름 칸은 원문에서 뺌
- 같은 점수·시간의 같은 순위: 지금 데이터에 같은 점수·시간이 없어 화면으로는 확인 못 함. DB 시험 06의 12번(1, 1, 3)으로 확인함
- 클로드의 시험 실수(기록): 20:18:04 첫 실행에서 9개 대회가 모두 0행으로 나옴. 순위표 행이 늦게 그려지는데 행을 기다리지 않고 셌기 때문임(같은 시각 DB는 행이 있고, 직접 연 순위표 화면은 2행). 행을 기다리게 고친 20:19:55 실행이 위 결과임. 그 앞 20:17:39 실행은 화면 이동을 기다리지 않아 화면 이름이 한 칸씩 밀려 4.1에는 쓰지 않음(S01 줄만 씀)

## 5. 12/4판에서 더한 것(공고 2.6.10항) 코드 확인(읽기만)

- 「source-save가 있으면 누름」: `app/contests/[id]/SetterPanel.tsx`에 `source-text`(90줄)와 `source-save`(98줄)가 있음
- 「본문 글과 question-approve가 같은 카드 안」: 초안마다 `<article>`(176줄) 안에 본문 `<p>{x.body}</p>`(177줄)와 `question-approve`(200줄)가 있음
- 공고에 없는 표지는 승인 취소 단추의 `question-unapprove` 하나(공고 2.6.5항의 다른 표지, E35와 같음)
- 로그인한 출제자 화면에서 실제로 누르는 확인은 이번에 하지 않음

## 6. 실행하지 않은 것

- S09(응시자 로그인 필요), 채점용 계정 5개 로그인, 비밀번호 일치, 깃허브 로그인 완료 뒤 복귀, KST 시각 입력으로 대회 열기 → 사용자가 직접 확인
