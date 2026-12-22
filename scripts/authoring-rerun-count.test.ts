// 다시 실행 집계 검사 — 실행을 왜 또 했는지 다섯으로 나누기, 하지 않았을 실행 세기, 이유마다 결과, 최종 확인에서 처음 나온 Fail
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { 빨강줄 } from './authoring-proc-rerun.js';
import { 다시실행세기, 다시실행읽기 } from './authoring-rerun-count.js';

/** 실행 하나 — 케이스마다 [번호, Fail 이유 | null(Pass)] 이고 2분 걸렸다 */
const 실행 = (파일: string, 수정: number, 기록: string, 판정들: [string, string | null][]): 빨강줄[] => 판정들.map(([tcId, 이유]) => ({ 파일, tcId, 수정, 기록, ms: 120_000, 오류: 이유 === null ? null : '깨짐', ...(이유 === null ? {} : { 이유 }) }));
const 세기 = (줄들: 빨강줄[], 종류: '앱' | '게임' = '앱') => 다시실행세기(줄들, 종류, (기록) => 기록.startsWith('끝'));

describe('다시실행세기', () => {
  it('첫 실행 · 그 파일만 수정한 뒤 · 같이 쓰는 파일을 수정한 뒤 · 수정 없이 · 최종 확인으로 나눠 횟수와 분을 센다', () => {
    const r = 세기([
      ...실행('p', 1, '1', [['A', null], ['B', '값이 다름']]),
      ...실행('q', 2, '2', [['C', '값이 다름']]),
      ...실행('p', 5, '3', [['A', null], ['B', '값이 다름']]),
      ...실행('p', 9, '4', [['A', null], ['B', null]]),
      ...실행('q', 9, '4', [['C', '값이 다름']]),
      ...실행('q', 9, '5', [['C', null]]),
      ...실행('p', 9, '끝-1', [['A', null], ['B', null]]),
    ]);
    expect(r?.kinds).toEqual({ first: { runs: 2, minutes: 4 }, ownEdit: { runs: 1, minutes: 2 }, sharedEdit: { runs: 2, minutes: 4 }, noEdit: { runs: 1, minutes: 2 }, final: { runs: 1, minutes: 2 } });
  });

  it('수정 없이 다시 실행한 것은 앞 Fail 이 모두 다시 볼 이유가 아닐 때, 또는 두 번째부터 하지 않았을 실행이다. 그때 Pass 로 변한 케이스도 센다', () => {
    const r = 세기([
      ...실행('p', 1, '1', [['A', '값이 다름'], ['B', '값을 못 읽음']]),
      ...실행('p', 1, '2', [['A', null], ['B', '값을 못 읽음']]),
      // 다시 볼 이유가 하나라도 있으면 첫 번째는 실행할 것이었다
      ...실행('q', 1, '3', [['C', '값이 다름'], ['D', '제한 시간 초과']]),
      ...실행('q', 1, '4', [['C', '값이 다름'], ['D', '제한 시간 초과']]),
      ...실행('q', 1, '5', [['C', '값이 다름'], ['D', null]]),
      // 앞 실행이 다 Pass 면 세지 않는다
      ...실행('r', 1, '6', [['E', null]]),
      ...실행('r', 1, '7', [['E', null]]),
    ]);
    expect(r?.skippable).toEqual({ runs: 2, minutes: 4, pass: 2 });
    expect(r?.reasons).toEqual({ '값이 다름': { fail: 4, rerun: 3, pass: 1 }, '값을 못 읽음': { fail: 2, rerun: 1, pass: 0 }, '제한 시간 초과': { fail: 2, rerun: 2, pass: 1 } });
  });

  it('가운데부터 실행해 판정이 없는 케이스는 앞 판정을 물려받고, 최종 확인에서 처음 Fail 한 케이스만 센다', () => {
    const r = 세기([
      ...실행('p', 1, '1', [['A', null], ['B', '값이 다름'], ['C', '값이 다름']]),
      ...실행('p', 2, '2', [['B', null], ['C', '값이 다름']]),
      ...실행('p', 2, '끝-1', [['A', '값이 다름'], ['B', null], ['C', '값이 다름']]),
    ]);
    expect(r?.finalFail).toBe(1);
  });

  it('기록 이름이 없는 옛 줄만 있으면 null 이다', () => {
    expect(세기([{ 파일: 'p', tcId: 'A', 수정: 1, 오류: null }])).toBeNull();
  });
});

describe('다시실행읽기', () => {
  it('결과 폴더의 앱 · 게임 판정 줄에서 최종 확인 기록을 나눠 센다. 줄이 없으면 null 이다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'rerun-count-'));
    try {
      expect(다시실행읽기(폴더)).toBeNull();
      const 줄들 = [...실행('p', 1, 'gate3-game-1~P1~1.json', [['A', '시작 상태가 다름']]), ...실행('p', 1, 'gate3-game-2~P1~1.json', [['A', null]]), ...실행('p', 1, 'gate3-game-끝-3~P1~1.json', [['A', null]])];
      writeFileSync(join(폴더, 'gate3-game-빨강.jsonl'), 줄들.map((x) => JSON.stringify(x)).join('\n') + '\n');
      const r = 다시실행읽기(폴더);
      expect([r?.kinds.first.runs, r?.kinds.noEdit.runs, r?.kinds.final.runs, r?.skippable.runs]).toEqual([1, 1, 1, 0]);
    } finally {
      rmSync(폴더, { recursive: true, force: true });
    }
  });
});
