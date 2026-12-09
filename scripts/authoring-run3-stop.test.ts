// 도중에 다시 안 돌 케이스 가르기 검사 — 표시한 빨강 중 값 다름만 실패에서 빼기 · 3번 Fail 제외 · 표시를 서버 고장 집계에서 빼기
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { 검증실패안내, 같은오류안내, 다름번호들, 멈춘읽기, 실패빨강 } from './authoring-run3-stop.js';

const 표시 = (파일: string, tcId: string | null) => ({ 파일, tcId, 오류: '기획서와 다름 표시' });

describe('실패빨강', () => {
  it('표시한 케이스라도 첫 오류가 검증 실패일 때만 뺀다 — 시간 초과 · 크래시는 센다', () => {
    const 빨강 = [['p.spec.ts A', { 상태: '빨강', 오류: '검증 실패: 한도 안내' }], ['p.spec.ts B', { 상태: '빨강', 오류: 'Test timeout of 120000ms exceeded.' }], ['q.spec.ts', { 상태: '빨강', 오류: '검증 실패: 다른 값' }]] as const;
    expect(실패빨강(빨강, [표시('p.spec.ts', 'A'), 표시('p.spec.ts', 'B')]).map(([이름]) => 이름)).toEqual(['p.spec.ts B', 'q.spec.ts']);
  });
});

describe('멈춘읽기', () => {
  it('게임 기록도 spec-differs.txt 에 표시한 케이스를 도중 다시 실행에서 뺀다 (2026-12-06 사용자)', () => {
    const d = mkdtempSync(join(tmpdir(), 'run3-stop-'));
    try {
      writeFileSync(join(d, 'spec-differs.txt'), 'G-FN-002\n');
      const 읽음 = 멈춘읽기(d, 'gate3-game', { 'g/P.spec.ts': 0 }, new Map(), () => ['G-FN-001', 'G-FN-002'], () => new Set());
      expect(읽음.다름).toEqual([표시('g/P.spec.ts', 'G-FN-002')]);
    } finally {
      rmSync(d, { recursive: true, force: true });
    }
  });

  it('2번째 최종 확인에서도 Fail 인 케이스는 더 수정하지 않는다 — 뒤에 Pass 한 케이스 · 보류로 돌린 케이스 · 1번만 한 프로시저는 빼고 파일은 중간 실행에서도 뺀다 (2026-12-09 사용자)', () => {
    const d = mkdtempSync(join(tmpdir(), 'run3-stop-'));
    const 판 = (기록: string, 시작: number, 케이스들: { tcId: string; 상태: '초록' | '빨강'; 오류: string | null }[]) => ({ 기록, 시작, 느림: false, 끝: false, 상태들: [케이스들.every((k) => k.상태 === '초록') ? 'expected' : 'unexpected'], 시간들: [1], 오류: null, 케이스들 });
    const 빨 = (tcId: string, 오류 = '시간 초과') => ({ tcId, 상태: '빨강' as const, 오류 });
    const 초 = (tcId: string) => ({ tcId, 상태: '초록' as const, 오류: null });
    try {
      const 판들 = new Map([
        ['p.spec.ts', [판('gate3-game-끝-1~P1~1.json', 100, [초('A'), 빨('B'), 빨('C'), 빨('D')]), 판('gate3-game-끝-2~P1~1.json', 200, [초('A'), 빨('B', '검증 실패: 금액'), 빨('C'), 빨('D')]), 판('gate3-game-7_1~P1~1.json', 300, [초('C')])]],
        ['q.spec.ts', [판('gate3-game-끝-1~P1~1.json', 100, [빨('A')])]],
      ]);
      const 읽음 = 멈춘읽기(d, 'gate3-game', { 'p.spec.ts': 0, 'q.spec.ts': 0 }, 판들, () => ['A', 'B', 'C', 'D'], (f) => new Set(f === 'p.spec.ts' ? ['D'] : []));
      expect(읽음.멈춘).toEqual([{ 파일: 'p.spec.ts', tcId: 'B', 오류: '검증 실패: 금액', 최종: true }]);
      expect([...읽음.멈춤]).toEqual(['p.spec.ts']);
    } finally {
      rmSync(d, { recursive: true, force: true });
    }
  });
});

describe('검증실패안내', () => {
  it('표시 안 한 검증 실패만 tcId 로 모아 기획서와 다름부터 가르라고 알린다 — 시간 초과 · 표시한 것은 안 싣는다', () => {
    const 빨강 = [
      ['p.spec.ts A', { 상태: '빨강', 오류: '검증 실패: 한도 안내' }],
      ['p.spec.ts B', { 상태: '빨강', 오류: 'Test timeout of 120000ms exceeded.' }],
      ['g/C-1.spec.ts', { 상태: '빨강', 오류: '검증 실패: 다른 값' }],
      ['p.spec.ts D', { 상태: '빨강', 오류: '검증 실패: 표시함' }],
    ] as const;
    const 말 = 검증실패안내(빨강, [표시('p.spec.ts', 'D')], '/결과');
    expect(말).toContain('검증 실패 2건');
    expect(말).toContain('/결과/spec-differs.txt');
    expect(말).toContain('A · C-1');
    expect(검증실패안내([빨강[1]], [], '/결과')).toBeNull();
    expect(검증실패안내([빨강[0]], [], '/결과', [표시('p.spec.ts', 'A')])).toBeNull();
  });
});

describe('다름번호들', () => {
  it('그 파일에 표시한 케이스 번호만 — 옛 꼴(tcId 없음)은 없다', () => {
    expect(다름번호들([표시('p.spec.ts', 'A'), 표시('q.spec.ts', 'B'), 표시('p.spec.ts', null)], 'p.spec.ts')).toEqual(['A']);
  });
});

describe('같은오류안내', () => {
  const 서버 = (이름: string) => [이름, { 상태: '빨강', 오류: 'socket hang up' }] as const;

  it('가른 빨강(멈춘 · 표시 · 멈춘 파일)을 빼고 셋이 남으면 안내를 찍고 true 다', () => {
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 빨강 = [서버('a'), 서버('b'), 서버('c'), 서버('d')];
    expect(같은오류안내(빨강, [], [표시('d', null)], new Set(), '앱')).toBe(true);
    expect(말).toHaveBeenCalledTimes(1);
    expect(같은오류안내(빨강, [], [표시('c', null), 표시('d', null)], new Set(), '앱')).toBe(false);
    expect(같은오류안내(빨강, [표시('c', null)], [], new Set(['d']), '앱')).toBe(false);
    말.mockRestore();
  });
});
