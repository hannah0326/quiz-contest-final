// 작성: 2026-12-12 01:09 KST
// 화면 꾸밈(과제 14 디자인): result 문구의 첫 낱말로 색 종류를 정함. 문구 자체는 바꾸지 않음
import { describe, expect, it } from 'vitest';
import { toneOf } from '@/lib/ui';

describe('toneOf', () => {
  it('제출은 ok', () => expect(toneOf('제출: 답안을 냈음. 내 점수 4점')).toBe('ok'));
  it('지각은 late', () => expect(toneOf('지각: 제한 시간(5분)이 지나 지각 제출로 기록됨')).toBe('late'));
  it('막힘은 block', () => expect(toneOf('막힘: 대회가 아직 시작하지 않음')).toBe('block'));
  it('실패는 fail', () => expect(toneOf('실패: 서버에 연결하지 못함')).toBe('fail'));
  it('그 밖의 문구는 info', () => expect(toneOf('저장함: 대회를 열었음')).toBe('info'));
  it('빈 문구도 info', () => expect(toneOf('')).toBe('info'));
});
