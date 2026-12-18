// 보류 근거 이어받기 — 빌드와 기획서 문장이 그대로인 보류 근거만 넘기고, 받아 온 기록은 이번 기록으로 세지 않는다
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 넘긴근거들, 넘긴근거이름 } from './authoring-held-carried.js';
import { 근거넘기기, 근거이어받기, 넘긴근거읽기 } from './authoring-held-carry.js';

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
});
const 새자리 = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'held-carry-'));
  자리들.push(d);
  return d;
};

const 판 = '20261204113212421-둘이판.json';
const 문장 = new Map([
  ['CAT-REQ-001', '둘이 같은 판에 들어간다'],
  ['CAT-REQ-002', '상점에서 고양이를 산다'],
]);
const 표 = (...출처들: string[]): string =>
  ['## 요구사항', '', '| 요구 | 축 | 출처 | tcId |', '|---|---|---|---|', ...출처들.map((x, i) => `| ${String(i + 1)} | 정상 | ${x} | 제거함(CAT-FN-00${String(i + 1)}) |`)].join('\n');

/** 작성 한 건의 트리와 자료 폴더. 기록은 game-play 에 둔다 */
function 작성(출처들: readonly string[], 기록들: Record<string, string> = {}): { 트리: string; 자료: string } {
  const 트리 = 새자리();
  mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
  writeFileSync(join(트리, 'docs', 'cases', 'CAT.md'), 표(...출처들));
  const 자료 = 새자리();
  mkdirSync(join(자료, 'game-play'));
  for (const [이름, 글] of Object.entries(기록들)) writeFileSync(join(자료, 'game-play', 이름), 글);
  return { 트리, 자료 };
}
const 재료 = (바탕: string, w: { 트리: string; 자료: string }, 빌드 = '59', 글 = 문장) => ({ 바탕, 접두사: 'CAT', 트리: w.트리, 자료: w.자료, 기록자리: 'game-play', 빌드, 문장: 글 });

describe('보류 근거 이어받기', () => {
  it('이번 기록을 댄 보류 줄을 넘기고, 다음 작성은 빌드와 기획서 문장이 같을 때만 그 기록을 받아 그 요구사항의 근거로 적는다', () => {
    const 바탕 = 새자리();
    const 앞 = 작성([`CAT-REQ-001 · 보류 — 둘이 판에 못 들어감(해 본 것: ${판} · 3번)`, 'CAT-REQ-002 · 보류 — 창을 못 엶(상점)'], { [판]: '{"판":1}' });
    근거넘기기(근거이어받기(재료(바탕, 앞), null).넘김, () => ({ 이번: new Set([판]), 비밀: [] }));
    expect(넘긴근거읽기(바탕, 'CAT').map((x) => [x.요구, x.빌드, x.기록.map((r) => r.이름)])).toEqual([[['CAT-REQ-001'], '59', [판]]]);

    const 뒤 = 작성([]);
    expect(근거이어받기(재료(바탕, 뒤), null).넘김.이어받은).toHaveLength(1);
    expect(readFileSync(join(뒤.자료, 'game-play', 판), 'utf8')).toBe('{"판":1}');
    expect(lstatSync(join(뒤.자료, 'game-play', 판)).mtimeMs).toBe(0);
    expect(넘긴근거들(뒤.자료)).toEqual(new Map([[판, new Set(['CAT-REQ-001'])]]));

    for (const [빌드, 글] of [['60', 문장], ['59', new Map([...문장, ['CAT-REQ-001', '셋이 같은 판에 들어간다']])]] as const) {
      const 다른 = 작성([]);
      expect(근거이어받기(재료(바탕, 다른, 빌드, 글), null).넘김.이어받은).toEqual([]);
      expect(existsSync(join(다른.자료, 'game-play', 판))).toBe(false);
      expect(existsSync(join(다른.자료, 넘긴근거이름))).toBe(false);
    }
  });

  it('이번 기록이 아닌 것 · 비밀번호가 든 것 · 없는 기록 · 경로 글자가 든 이름은 넘기지 않는다', () => {
    const 바탕 = 새자리();
    const 앞 = 작성(
      [
        'CAT-REQ-001 · 보류 — 판이 안 열림(해 본 것: 20261204000000000-배울때.json)',
        'CAT-REQ-001 · 보류 — 판이 안 열림(해 본 것: 20261204000000001-로그인.json)',
        'CAT-REQ-002 · 보류 — 판이 안 열림(해 본 것: 20261204000000002-없음.json)',
        'CAT-REQ-002 · 보류 — 판이 안 열림(해 본 것: 20261204000000003-../../밖.json)',
      ],
      { '20261204000000000-배울때.json': '{}', '20261204000000001-로그인.json': '{"적기":"pw-secret-1"}' },
    );
    const 이번 = new Set(['20261204000000001-로그인.json', '20261204000000002-없음.json', '20261204000000003-../../밖.json']);
    근거넘기기(근거이어받기(재료(바탕, 앞), null).넘김, () => ({ 이번, 비밀: ['pw-secret-1'] }));
    expect(넘긴근거읽기(바탕, 'CAT')).toEqual([]);
  });

  it('이어받은 근거는 이번 작성이 그 요구사항의 보류 줄을 다시 적었을 때만 다시 정하고, 보류 줄이 없으면(중간에 중단 · 일반 케이스만 씀) 그대로 넘긴다', () => {
    const 바탕 = 새자리();
    const 앞 = 작성([`CAT-REQ-001 · 보류 — 둘이 판에 못 들어감(해 본 것: ${판})`], { [판]: '{}' });
    근거넘기기(근거이어받기(재료(바탕, 앞), null).넘김, () => ({ 이번: new Set([판]), 비밀: [] }));
    const 넘겨보기 = (출처들: string[]) => {
      const w = 작성(출처들);
      근거넘기기(근거이어받기(재료(바탕, w), null).넘김, () => ({ 이번: new Set(), 비밀: [] }));
      return 넘긴근거읽기(바탕, 'CAT').map((x) => x.요구.join());
    };
    expect(넘겨보기([])).toEqual(['CAT-REQ-001']);
    expect(넘겨보기(['CAT-REQ-001 · 기획서'])).toEqual(['CAT-REQ-001']);
    expect(넘겨보기([`CAT-REQ-001 · 보류 — 둘이 판에 못 들어감(해 본 것: ${판} · 앞 작성 기록)`])).toEqual(['CAT-REQ-001']);
    expect(넘겨보기(['CAT-REQ-001 · 보류 — 다른 이유(해 본 것: 20261204000000009-배울때.json)'])).toEqual([]);
  });

  it('같은 이름의 기록이 이미 있으면(이어하기) 그대로 둔다', () => {
    const 바탕 = 새자리();
    const 앞 = 작성([`CAT-REQ-001 · 보류 — 둘이 판에 못 들어감(해 본 것: ${판})`], { [판]: '{"앞":1}' });
    근거넘기기(근거이어받기(재료(바탕, 앞), null).넘김, () => ({ 이번: new Set([판]), 비밀: [] }));
    writeFileSync(join(앞.자료, 'game-play', 판), '{"이어하기":1}');
    expect(근거이어받기(재료(바탕, 앞), null).넘김.이어받은).toHaveLength(1);
    expect(readFileSync(join(앞.자료, 'game-play', 판), 'utf8')).toBe('{"이어하기":1}');
  });
});
