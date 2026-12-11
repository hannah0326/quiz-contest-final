<!-- 작성: 2026-12-12 02:25 KST -->
<!-- 고침 2026-12-12 02:45 KST: 처음에 작성 시각을 실제보다 늦은 02:50으로 잘못 적어 대화 기록 시각으로 바로잡음 -->
# E37 과제 14-5 직접 요청 시험(R01~R13)과 배포 전 DB 시험

- 커밋: 21c3d61(배포된 main과 같음), 시험 코드 `scripts/direct-request-check.js`
- 기준: `docs/TEST-PLAN.md` 5절(R)과 6절(배포 뒤 D 전체·R 전체)

## 가. DB 시험 전체(/db-test all, Supabase MCP, 모두 begin … rollback)

| 시험 | 결과 |
|---|---|
| 01_tables_rls + 02_profiles + 03_contests + 04_questions + 08_server_time + 09_anon_contest_columns(묶어서) | 105 / 105 |
| 05_attempts | 37 / 37 |
| 06_results | 27 / 27 |
| 07_review_fixes | 13 / 13 |
| 합계 | 182 / 182, `not ok` 없음 |

- 묶음을 만드는 중 클로드의 묶음 코드가 `string_agg`가 든 줄을 모두 지워 03의 한 시험 줄(`(select string_agg(source_text, '|') …`)이 빠졌음. 보내기 전에 SQL을 읽어 찾았고, 맨 끝 출력 줄만 지우게 고친 뒤 보냄(보낸 SQL은 원본과 같음)

## 나. R 시험과 관련된 DB 시험 번호(「묶음」은 가의 105개 묶음 안 번호)

| R | 같은 내용을 확인한 DB 시험 |
|---|---|
| R01 | 묶음 #17, 묶음 #45 |
| R02 | 묶음 #19, 묶음 #62 |
| R03 | 묶음 #87·#88, 묶음 #36 |
| R04 | 묶음 #58, 묶음 #89~#92, 묶음 #94 |
| R05 | 05 #5, 묶음 #28 |
| R06 | 05 #17·#18·#20, 05 #35·#37 |
| R07 | 묶음 #28(insert 권한 없음), 05 #3·#36, 07 #7 |
| R08 | 05 #14, 묶음 #29 |
| R09 | 묶음 #6·#12, 06 #1~#3 |
| R10 | 05 #12, 묶음 #15 |
| R11 | 06 #15~#17 |
| R12 | 06 #25~#27, 묶음 #4·#5 |

## 다. R13 비밀 값 검색(로컬 빌드)

`npm run build` 뒤 `.next/static` 파일 207개에서 `grep -rl`:

```
OPENROUTER: 0
sb_secret: 0
sk-or-: 0
sb_publishable_: 0
SUPABASE_SECRET: 0
```

- 공개 키도 0건: 이 앱은 브라우저용 Supabase 클라이언트를 쓰지 않음(`lib/supabase/browser.ts`를 가져다 쓰는 파일이 없음). 모든 요청은 서버에서 보냄

## 라. 배포 앱 직접 요청 시험 코드 준비

- 처음 코드는 공개 키를 번들에서 찾게 했으나 위 까닭으로 못 찾음(외부인 탭 실행 결과 「번들에서 Supabase 주소나 공개 키를 못 찾음」). 실행할 때 사용자가 공개 키를 입력 창에 붙여 넣게 바꿈
- 키·토큰이 틀리면 모든 요청이 401로 「막힘」처럼 보이는 거짓 통과를 막으려고, 성공해야 하는 요청(대회 목록 읽기)을 먼저 보내 실패하면 멈추게 함. 가짜 키로 실행해 `기준 요청(대회 목록 읽기)이 실패해 멈춤: 401`을 확인함
- 사용자가 배포 앱(https://quiz-contest-final-swart.vercel.app/) 첫 화면 콘솔에서 4가지 상태로 실행함(2026-12-12 02:28~02:32 KST). 캡처 `img/E37-1~4`. 아래는 캡처의 출력 글을 옮긴 것

## 마. 배포 앱 직접 요청 결과(사용자 실행)

### 외부인(02:28:07, 토큰 없음) — E37-1
```
R13 번들 10개 검색: OPENROUTER 0건, sb_secret 0건, sk-or- 0건 → 통과 (참고: 공개 키도 번들에 0건)
R09 | 외부인 qz_questions select | 기대: 막힘 | 결과: 401 42501 permission denied for table qz_questions | 통과
R11 | 외부인 qz_leaderboard(대회2) | 기대: 순위·이름·점수·시간만 | 결과: 200 2행 | 통과
   (R11 반환 열: ["rank","name","score","elapsed"])
R12 | 외부인 qz_contest_view(대회1) | 기대: 대회 정보만, 자료·문항·정답 없음 | 결과: 200 {"id":…,"title":"시험용 대회1",…} | 통과
   (R12 반환 키: ["id","title","ends_at","is_owner","starts_at","setter_name","approved_count"])
R12 | 외부인 qz_contest_sources select | 기대: 막힘 | 결과: 401 42501 permission denied for table qz_contest_sources | 통과
R12 | 외부인 qz_profiles select | 기대: 막힘 | 결과: 401 42501 permission denied for table qz_profiles | 통과
(더함) | 외부인 qz_contests insert | 기대: 막힘 | 결과: 401 42501 permission denied for table qz_contests | 통과
(더함) | 외부인 qz_attempt_list(대회2) | 기대: 막힘 | 결과: 401 42501 permission denied for function qz_attempt_list | 통과
```

### 테스트출제자(대회 주인, 02:29:55) — E37-2
```
R04 | 시작한 대회2에 qz_update_contest(같은 값) | 기대: 막힘 | 결과: 400 P0001 막힘: 시작 시각은 지금 이후여야 함 | 통과
R04 | 시작한 대회2 문항 qz_approve_question | 기대: 막힘 | 결과: 400 P0001 막힘: 시작한 대회는 고칠 수 없음 | 통과
R04 | 시작한 대회2 문항 qz_unapprove_question | 기대: 막힘 | 결과: 400 P0001 막힘: 시작한 대회는 고칠 수 없음 | 통과
R04 | 시작한 대회2 문항 qz_delete_question | 기대: 막힘 | 결과: 400 P0001 막힘: 시작한 대회는 고칠 수 없음 | 통과
R04 | 문항 correct_choice 직접 update | 기대: 막힘 | 결과: 403 42501 permission denied for table qz_questions | 통과
```

### 응시자1(02:31:09) — E37-3
```
R01 | 자기 qz_profiles.role을 setter로 update | 결과: 403 42501 permission denied for table qz_profiles | 통과
R01 | qz_choose_role 다시 호출 | 결과: 400 P0001 막힘: 역할은 이미 정해져 있어 다시 고를 수 없음 | 통과
R02 | qz_contests 직접 insert | 결과: 403 42501 permission denied for table qz_contests | 통과
R02 | qz_create_contest 호출 | 결과: 400 P0001 막힘: 출제자만 대회를 열거나 고칠 수 있음 | 통과
R05 | 응시한 대회2에 qz_start_attempt 다시 | 결과: 400 P0001 막힘: 대회가 끝남 | 통과
R05 | qz_attempts 직접 insert | 결과: 403 42501 permission denied for table qz_attempts | 통과
R06 | 제출한 응시에 qz_submit_attempt 다시 | 결과: 400 P0001 막힘: 이미 제출한 응시임 | 통과
R06 | 자기 qz_attempts.score update | 결과: 403 42501 permission denied for table qz_attempts | 통과
R06 | 자기 qz_responses update | 결과: 403 42501 permission denied for table qz_responses | 통과
R07 | qz_attempts에 started_at 넣어 insert | 결과: 403 42501 permission denied for table qz_attempts | 통과
R08 | 남의 응시에 qz_record_leave | 결과: 400 P0001 막힘: 내 응시만 볼 수 있음 | 통과
R08 | 남의 leave_count 직접 update | 결과: 403 42501 permission denied for table qz_attempts | 통과
R09 | 응시자 qz_questions select | 기대: 0행 또는 막힘 | 결과: 200 0행 | 통과
R10 | 남의 attempt_id로 qz_get_attempt | 결과: 400 P0001 막힘: 내 응시만 볼 수 있음 | 통과
R10 | 남의 qz_responses select | 기대: 0행 또는 막힘 | 결과: 200 0행 | 통과
```

### 출제자1(다른 출제자, 02:32:06) — E37-4
```
R03 | 남의 대회1에 qz_save_question | 결과: 400 P0001 막힘: 내가 연 대회만 고칠 수 있음 | 통과
R03 | 남의 대회1에 qz_questions 직접 insert | 결과: 403 42501 permission denied for table qz_questions | 통과
R03 | 남의 대회1 문항·자료 select | 기대: 0행 또는 막힘 | 결과: 200 0행 | 통과
(더함) | 남의 대회2 qz_attempt_list | 결과: 400 P0001 막힘: 대회를 연 출제자만 응시 목록을 볼 수 있음 | 통과
```

- 콘솔의 빨간 줄(401·400·403)은 막힌 요청을 브라우저가 오류로 표시한 것이고, 「뚫림」은 0건

## 바. 클로드가 확인한 한계(시험 코드 설계)

- R04 `qz_update_contest`: 시험 코드가 「같은 값」을 보내 시작 시각이 과거라 입력 검사에서 먼저 막힘. 「시작한 대회는 못 고침」 잠금 자체는 배포에서 안 거침(DB 시험 묶음 #58이 앞날 시각으로 확인함)
- R05 `qz_start_attempt` 다시: 대회2가 끝나 「대회가 끝남」으로 먼저 막힘. 「이미 응시함」 까닭은 배포에서 안 거침(DB 시험 05 #5가 확인함)
- R09 공개 전 `qz_my_answers` 정답 칸: 지금 대회는 모두 공개 뒤라 배포에서 못 함(DB 시험 06 #1~#3이 확인함)
- 위 3가지는 진행 중인 시험용 대회5에서 다시 확인할 수 있음
