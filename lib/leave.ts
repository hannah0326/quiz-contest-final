// 작성: 2026-12-13 00:48 KST
// 화면 이탈 세기(공고 2.2절 8번: 막지 않고 횟수만 기록). 브라우저 이벤트를 받아 「한 번 나갔다 온 것」을 1번으로 셈(E45)
// - 탭·창 전환: 나갈 때 바로 셈. blur와 hidden이 함께 와도, 돌아올 때까지는 한 번
// - 새로 고침: 세지 않음(E38). 페이지를 내리는 동안의 이벤트는 무시하고, 내린 표시만 남겨 다시 열 때 가림
// - 앱 안 링크(로고 등)로 나감: 응시 화면이 치워질 때 바로 셈
// - 탭을 닫거나 다른 주소로 감: 새로 고침과 그 순간에는 구분할 수 없어, 같은 브라우저에서 다시 열 때 셈
import { isNewLeave, leaveOnReturn } from '@/lib/attempt';

// 새로 고침을 누른 뒤 이 시간 동안은 「내리는 중」으로 봄. 멈춤을 눌러 페이지가 남으면 이 시간이 지나 다시 세기 시작함
export const UNLOAD_HINT_MS = 5000;

export type LeaveStore = { get: () => boolean; set: () => void; clear: () => void };
// navType: performance의 navigation 항목 type. loadedHere: 그 문서를 처음 연 주소가 응시 화면인지. hidden: 열릴 때 숨은 탭인지
export type OpenInfo = { navType: string | undefined; loadedHere: boolean; hidden: boolean };

export function createLeaveTracker({ now, record, store }: { now: () => number; record: () => void; store: LeaveStore }) {
  let lastAt: number | null = null;
  let away = false; // 나가서 이미 셌고 아직 돌아오지 않음
  let hintAt: number | null = null; // beforeunload가 온 때
  let gone = false; // pagehide가 옴(페이지가 내려감)
  let done = false; // 제출함

  function count() {
    const t = now();
    if (!isNewLeave(lastAt, t)) return;
    lastAt = t;
    record();
  }
  // 다른 문서에서 남긴 「내린 표시」를 읽고 지움
  function takeMark() {
    const left = store.get();
    store.clear();
    return left;
  }

  return {
    open({ navType, loadedHere, hidden }: OpenInfo) {
      gone = false;
      hintAt = null;
      away = false;
      // 다른 화면에서 새로 고친 문서라면(loadedHere가 아니면) 그 reload는 응시 화면의 것이 아님
      const left = takeMark();
      const returned = leaveOnReturn(left, loadedHere ? navType : undefined);
      // 새로 고침하자마자 다른 탭으로 가서 숨은 채 열린 것도 나간 것임
      if (done || !(returned || (left && hidden))) return;
      away = hidden;
      count();
    },
    // visibilitychange(hidden), blur
    out() {
      if (done || gone || away) return;
      if (hintAt !== null && now() - hintAt < UNLOAD_HINT_MS) return;
      away = true;
      count();
    },
    // visibilitychange(visible), focus
    back() {
      away = false;
    },
    beforeUnload() {
      hintAt = now();
    },
    pageHide() {
      gone = true;
      // 이미 나가서 센 뒤에 닫힌 것이면 표시를 남기지 않음(한 번 나간 것을 두 번 세지 않게)
      if (!done && !away) store.set();
    },
    // 뒤로 가기 캐시(bfcache)로 문서가 그대로 되살아남
    pageShow(persisted: boolean) {
      if (!persisted) return;
      gone = false;
      hintAt = null;
      away = false;
      if (takeMark() && !done) count();
    },
    // 앱 안 링크로 나가 응시 화면이 치워짐
    unmount() {
      if (done || gone) return;
      store.clear();
      if (!away) count();
    },
    submitted() {
      done = true;
      store.clear();
    },
  };
}
