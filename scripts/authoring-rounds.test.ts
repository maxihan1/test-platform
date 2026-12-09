// 작성 실행의 차수 테스트 — 3차 상한 · 차수 실행 중 수정은 다음 차수로 · 회귀 표시 (작성-프로시저.md "실행은 3차까지다")
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { 빨강줄 } from './authoring-proc-rerun.js';
import { type 차수, 차수알림, 차수읽기, 차수적기, 차수정하기, 차수표시, 회귀들, 회귀말 } from './authoring-rounds.js';

const 차 = (번: number, 시작: number, 대상: Record<string, number>): 차수 => ({ 번, 시작, 대상 });
const 남은것 = (파일들: readonly string[]) => (미룰: ReadonlySet<string>) => 파일들.some((f) => !미룰.has(f));
const 줄 = (tcId: string, 실행: number, 오류: string | null): 빨강줄 => ({ 파일: 'shop/a.spec.ts', tcId, 수정: 1, 오류, 실행 });

describe('차수정하기 — 전체 3차까지 · 실행 중 수정은 다음 차수로', () => {
  it('차수가 없고 실행할 것이 있으면 1차를 연다', () => {
    expect(차수정하기([], { A: 1, B: 1 }, 남은것(['A', 'B']))).toEqual({ 상태: '새', 번: 1 });
  });

  it('1차에 남은 것이 있으면 잇고, 1차 시작 뒤 수정한 파일은 미룬다', () => {
    expect(차수정하기([차(1, 10, { A: 1, B: 1 })], { A: 5, B: 1 }, 남은것(['A', 'B']))).toEqual({ 상태: '이어', 번: 1, 미룸: ['A'] });
  });

  it('미룬 파일만 남았으면 1차를 닫고 2차를 연다 — 수정은 차수 사이에 모인다', () => {
    expect(차수정하기([차(1, 10, { A: 1, B: 1 })], { A: 5, B: 1 }, 남은것(['A']))).toEqual({ 상태: '새', 번: 2 });
  });

  it('새 파일도 그 차수 대상에 없으니 미룬다', () => {
    expect(차수정하기([차(1, 10, { A: 1 })], { A: 1, C: 7 }, 남은것(['A', 'C']))).toEqual({ 상태: '이어', 번: 1, 미룸: ['C'] });
  });

  it('3차가 다 끝나면 더 수정해도 새 차수를 열지 않는다', () => {
    expect(차수정하기([차(1, 10, {}), 차(2, 20, {}), 차(3, 30, { A: 1 })], { A: 9 }, 남은것(['A']))).toEqual({ 상태: '끝', 번: 3 });
  });

  it('3차에 미룬 파일은 실행하지 않고 남은 것만 잇는다', () => {
    expect(차수정하기([차(1, 10, {}), 차(2, 20, {}), 차(3, 30, { A: 1, B: 1 })], { A: 9, B: 1 }, 남은것(['A', 'B']))).toEqual({ 상태: '이어', 번: 3, 미룸: ['A'] });
  });

  it('최종 확인을 시작했으면 상한 전이어도 새 차수를 열지 않는다', () => {
    expect(차수정하기([차(1, 10, { A: 1 })], { A: 9 }, 남은것(['A']), true)).toEqual({ 상태: '끝', 번: 1 });
  });

  it('실행할 것이 없으면 끝이다', () => {
    expect(차수정하기([차(1, 10, { A: 1 })], { A: 1 }, 남은것([]))).toEqual({ 상태: '끝', 번: 1 });
  });
});

describe('차수 기록 · 알림', () => {
  it('적은 차수를 그대로 읽고, 깨진 줄은 건너뛴다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), '차수-'));
    expect(차수읽기(폴더, 'gate3-app')).toEqual([]);
    차수적기(폴더, 'gate3-app', 차(1, 10, { A: 1 }));
    차수적기(폴더, 'gate3-app', 차(2, 20, { A: 2 }));
    expect(차수읽기(폴더, 'gate3-app')).toEqual([차(1, 10, { A: 1 }), 차(2, 20, { A: 2 })]);
    expect(차수읽기(폴더, 'gate3-web')).toEqual([]);
  });

  it('새 차수 · 미룬 파일 · 상한을 알리고, 미룬 것 없이 잇기는 조용하다', () => {
    expect(차수알림('[앱]', { 상태: '새', 번: 2 }, true)).toMatch(/^\[앱\] 2\/3차 시작/);
    expect(차수알림('[앱]', { 상태: '이어', 번: 1, 미룸: [] }, true)).toBeNull();
    expect(차수알림('[앱]', { 상태: '이어', 번: 3, 미룸: ['A'] }, true)).toContain('3차가 마지막이라 실행하지 않는다: A');
    expect(차수알림('[앱]', { 상태: '끝', 번: 3 }, true)).toContain('최종 확인만 남았다');
    expect(차수알림('[웹]', { 상태: '끝', 번: 3 }, false)).not.toContain('최종 확인');
    expect(차수알림('[앱]', { 상태: '끝', 번: 1 }, true)).toBeNull();
  });

  it('반복 횟수 줄 앞 표시는 가장 늦은 차수 · 최종 확인 중이면 최종 확인', () => {
    expect(차수표시([], false)).toBeNull();
    expect(차수표시([차(1, 1, {}), 차(2, 2, {})], false)).toBe('2/3차');
    expect(차수표시([차(1, 1, {})], true)).toBe('최종 확인');
  });
});

describe('회귀들 — 앞 차수 Pass 가 이번에 Fail 이면 수정을 복원하게 알린다', () => {
  const 줄들 = [줄('A-001', 5, null), 줄('A-002', 5, '요소 없음'), 줄('A-003', 5, null), 줄('A-001', 25, '버튼 없음'), 줄('A-002', 25, '요소 없음'), 줄('A-003', 25, '검증 실패: 금액')];

  it('2차 시작 전 마지막 판정이 Pass 이고 이번에 Fail 인 케이스만 — 원래 Fail 이던 것은 아니다', () => {
    expect(회귀들(줄들, 20, 25, new Set()).map((x) => x.tcId)).toEqual(['A-001', 'A-003']);
  });

  it('기획서와 다름 표시 케이스의 확인 문장 Fail 은 회귀가 아니다', () => {
    expect(회귀들(줄들, 20, 25, new Set(['A-003'])).map((x) => x.tcId)).toEqual(['A-001']);
  });

  it('안내는 복원하고 남은 Fail 로 두라고 한다', () => {
    expect(회귀말([])).toBeNull();
    expect(회귀말(회귀들(줄들, 20, 25, new Set()))).toContain("held: '보류 — 남은 Fail(<마지막 오류 줄>)'");
  });
});
