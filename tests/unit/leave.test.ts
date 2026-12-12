// 작성: 2026-12-13 00:47 KST
// 화면 이탈 세기(E45): 브라우저가 실제로 보낸 이벤트 순서(E45 측정)를 그대로 넣어, 벗어난 만큼만 세는지 봄
import { describe, expect, it } from 'vitest';
import { createLeaveTracker } from '@/lib/leave';

// 브라우저 하나: 저장소는 탭이 닫혀도 남고, 문서(doc)를 새로 열 때마다 세는 쪽의 상태는 처음부터 시작함
function browser() {
  let t = 10_000;
  let mark = false;
  let count = 0;
  const store = { get: () => mark, set: () => void (mark = true), clear: () => void (mark = false) };
  return {
    doc: () => createLeaveTracker({ now: () => t, record: () => void count++, store }),
    wait: (ms: number) => void (t += ms),
    count: () => count,
    marked: () => mark,
  };
}
const HERE = { navType: 'navigate', loadedHere: true, hidden: false };
const RELOAD = { navType: 'reload', loadedHere: true, hidden: false };

describe('새로 고침은 세지 않음(E38이 다시 생기지 않게)', () => {
  it('새로 고침을 여러 번 해도 0번', () => {
    const b = browser();
    let d = b.doc();
    d.open(HERE);
    for (let i = 0; i < 3; i++) {
      b.wait(3000);
      d.beforeUnload();
      d.pageHide();
      d.out(); // pagehide 뒤에 오는 visibilitychange(hidden)
      b.wait(300);
      d = b.doc();
      d.open(RELOAD);
    }
    expect(b.count()).toBe(0);
  });
  it('느린 새로 고침 중에 온 blur와, 8초 뒤에 온 pagehide·hidden도 세지 않음', () => {
    const b = browser();
    const d = b.doc();
    d.open(HERE);
    b.wait(3000);
    d.beforeUnload();
    b.wait(100);
    d.out();
    d.back();
    b.wait(8000);
    d.pageHide();
    d.out();
    b.doc().open(RELOAD);
    expect(b.count()).toBe(0);
  });
  it('pagehide보다 hidden이 먼저 오는 브라우저에서도 세지 않음', () => {
    const b = browser();
    const d = b.doc();
    d.open(HERE);
    b.wait(3000);
    d.beforeUnload();
    d.out();
    d.pageHide();
    b.doc().open(RELOAD);
    expect(b.count()).toBe(0);
  });
});

describe('탭·창 전환', () => {
  it('blur와 hidden이 함께 와도 1번, 돌아왔다 다시 나가면 2번', () => {
    const b = browser();
    const d = b.doc();
    d.open(HERE);
    b.wait(3000);
    d.out();
    b.wait(1500); // 1초가 넘게 떨어져 와도 한 번 나간 것임
    d.out();
    d.back();
    b.wait(2000);
    d.out();
    expect(b.count()).toBe(2);
  });
  it('새로 고침을 누르고 멈춘 뒤의 탭 전환은 셈', () => {
    const b = browser();
    const d = b.doc();
    d.open(HERE);
    b.wait(3000);
    d.beforeUnload();
    b.wait(6000);
    d.out();
    expect(b.count()).toBe(1);
  });
  it('새로 고침하자마자 다른 탭으로 가서, 숨은 채로 다시 열리면 셈', () => {
    const b = browser();
    const d = b.doc();
    d.open(HERE);
    b.wait(3000);
    d.beforeUnload();
    b.wait(300);
    d.out();
    d.pageHide();
    b.doc().open({ ...RELOAD, hidden: true });
    expect(b.count()).toBe(1);
  });
});

describe('앱 안 링크(로고)로 나감', () => {
  it('나갈 때 1번 세고, 돌아올 때나 돌아와 새로 고칠 때는 더 세지 않음', () => {
    const b = browser();
    let d = b.doc();
    d.open(HERE);
    b.wait(3000);
    d.unmount();
    expect(b.count()).toBe(1);
    b.wait(3000);
    d.open(HERE);
    b.wait(3000);
    d.beforeUnload();
    d.pageHide();
    d = b.doc();
    d.open(RELOAD);
    expect(b.count()).toBe(1);
  });
  it('제출한 뒤 내 답안으로 가는 것은 세지 않음', () => {
    const b = browser();
    const d = b.doc();
    d.open(HERE);
    b.wait(3000);
    d.submitted();
    d.out();
    d.unmount();
    d.pageHide();
    expect(b.count()).toBe(0);
    expect(b.marked()).toBe(false);
  });
});

describe('탭을 닫거나 다른 주소로 갔다가 다시 엶', () => {
  it('탭을 닫고 새 탭에서 다시 열면 1번', () => {
    const b = browser();
    const d = b.doc();
    d.open(HERE);
    b.wait(3000);
    d.beforeUnload();
    d.pageHide();
    d.out();
    const e = b.doc();
    e.open(HERE);
    expect(b.count()).toBe(1);
    expect(b.marked()).toBe(false);
  });
  it('이미 다른 탭으로 나가 센 뒤에 응시 탭을 닫고 다시 열면 합쳐서 1번', () => {
    const b = browser();
    const d = b.doc();
    d.open(HERE);
    b.wait(3000);
    d.out();
    b.wait(2000);
    d.beforeUnload();
    d.pageHide();
    b.doc().open(HERE);
    expect(b.count()).toBe(1);
  });
  it('다른 주소에서 새로 고침한 뒤 앱 링크로 돌아와도 셈(문서의 reload는 응시 화면의 것이 아님)', () => {
    const b = browser();
    const d = b.doc();
    d.open(HERE);
    b.wait(3000);
    d.beforeUnload();
    d.pageHide();
    b.doc().open({ ...RELOAD, loadedHere: false });
    expect(b.count()).toBe(1);
  });
  it('뒤로 가기 캐시로 되살아나면 1번 세고, 그 뒤의 탭 전환도 셈', () => {
    const b = browser();
    const d = b.doc();
    d.open(HERE);
    b.wait(3000);
    d.beforeUnload();
    d.pageHide();
    b.wait(3000);
    d.pageShow(true);
    expect(b.count()).toBe(1);
    b.wait(3000);
    d.out();
    expect(b.count()).toBe(2);
  });
  it('처음 열 때와 처음 열 때의 pageshow는 세지 않음', () => {
    const b = browser();
    const d = b.doc();
    d.open(HERE);
    d.pageShow(false);
    expect(b.count()).toBe(0);
  });
});
