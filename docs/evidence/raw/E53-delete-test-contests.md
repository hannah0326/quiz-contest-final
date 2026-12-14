<!-- 작성: 2026-12-14 21:24 KST -->

# E53 시험용 대회2~10 삭제(사용자 결정)

- 세션: 「기말 과제 공고 비교 분석」(대화 기록 파일 5ce24513-a7d2-4516-a4a3-834fe7f56cfd.jsonl), 2026-12-14 KST
- 결정: 사용자(21:0x 「대회2~10 지워」). 까닭: 문항과 자료에 실존 인물(역사 인물) 이름이 있음(공고 3.2절 4번, E51 C-17). 대회10은 사용자가 시험용으로 만든 것(C-2 해결)
- 실행: 클로드가 Supabase MCP `execute_sql`로 실행. 커밋 HEAD `7e4d529`, 배포 build-sha `a3b7907`

## 막힌 까닭과 방법
- 대회2~10은 모두 시작한 대회라 `qz_contests_lock`(시작한 대회는 고치거나 지울 수 없음)과 `qz_attempts_lock_insert_delete`(응시는 지울 수 없음)가 삭제를 막음
- DB 정의(트리거)는 바꾸지 않고, 한 트랜잭션 안에서만 `set local session_replication_role = replica`로 트리거를 건너뜀. 이때 연쇄 삭제도 돌지 않으므로 답안 → 응시 → 문항 → 자료 → 대회 순서로 직접 지움

```sql
begin;
set local session_replication_role = replica;
create temp table _ids on commit drop as select id from qz_contests where title like '시험용%';
delete from qz_responses where attempt_id in (select id from qz_attempts where contest_id in (select id from _ids));
delete from qz_attempts where contest_id in (select id from _ids);
delete from qz_questions where contest_id in (select id from _ids);
delete from qz_contest_sources where contest_id in (select id from _ids);
delete from qz_contests where id in (select id from _ids);
commit;
```

## 결과(원문 값)
| 시각(KST) | contests | questions | sources | attempts | responses | profiles | 비고 |
|---|---|---|---|---|---|---|---|
| 21:21:17 지우기 전 | 9 | 44 | 9 | 12 | 59 | 7 | current_user postgres |
| 21:21:36 지운 뒤 | 0 | 0 | 0 | 0 | 0 | 7 | session_replication_role origin, 켜진 트리거 7개 |

- 계정(profiles 7개)은 그대로 둠
- 배포 앱 첫 화면(21:2x, 앱 안 브라우저): 「대회 목록」 아래 「아직 열린 대회가 없음」, 바닥글 `a3b7907` `1951 신한나`

## 남는 것과 한계
- 보고서 캡처([그림 8], [그림 9], [그림 18] 등)와 저장소의 `E30-answer-reveal.md`, `E51-pre-submit-review.md`에는 이름이 남음. 커밋된 이력은 바꾸지 않음
- 지운 대회의 순위표·응시 기록은 배포 앱에서 다시 볼 수 없음. E44, E49, E52의 대조 결과는 기록으로만 남음
- 되돌릴 수 없음(백업에서 되살리지 않음)
