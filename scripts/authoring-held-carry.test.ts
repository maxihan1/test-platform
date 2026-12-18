// 보류 근거 이어받기 — 빌드와 기획서 문장이 그대로인 보류 근거만 넘기고, 받아 온 기록은 이번 기록으로 세지 않는다
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 넘긴근거들, 넘긴근거이름 } from './authoring-held-carried.js';
import { 근거넘기기, 근거이어받기, 넘긴근거읽기, 바이트상한까지 } from './authoring-held-carry.js';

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

/** 작성 한 건의 트리와 자료 폴더. 표는 작성을 시작할 때의 케이스 목록이고, 기록은 game-play 에 둔다 */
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
/** 시작 표로 작성을 열어 이어받고, 작성이 표를 끝 표로 바꾼 뒤 종료하며 다음 작성에 넘긴다 */
function 한작성(바탕: string, 시작: readonly string[], 끝: readonly string[], 이번: ReadonlySet<string>, 기록들: Record<string, string> = {}, 비밀: readonly string[] = []): { 트리: string; 자료: string } {
  const w = 작성(시작, 기록들);
  const { 넘김 } = 근거이어받기(재료(바탕, w), null);
  writeFileSync(join(w.트리, 'docs', 'cases', 'CAT.md'), 표(...끝));
  근거넘기기(넘김, () => ({ 이번, 비밀 }));
  return w;
}

describe('보류 근거 이어받기', () => {
  it('이번 기록을 댄 보류 줄을 넘기고, 다음 작성은 빌드와 기획서 문장이 같을 때만 그 기록을 받아 그 요구사항의 근거로 적는다', () => {
    const 바탕 = 새자리();
    한작성(바탕, [], [`CAT-REQ-001 · 보류 — 둘이 판에 못 들어감(해 본 것: ${판} · 3번)`, 'CAT-REQ-002 · 보류 — 창을 못 엶(상점)'], new Set([판]), { [판]: '{"판":1}' });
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
    const 이번 = new Set(['20261204000000001-로그인.json', '20261204000000002-없음.json', '20261204000000003-../../밖.json']);
    한작성(
      바탕,
      [],
      [
        'CAT-REQ-001 · 보류 — 판이 안 열림(해 본 것: 20261204000000000-배울때.json)',
        'CAT-REQ-001 · 보류 — 판이 안 열림(해 본 것: 20261204000000001-로그인.json)',
        'CAT-REQ-002 · 보류 — 판이 안 열림(해 본 것: 20261204000000002-없음.json)',
        'CAT-REQ-002 · 보류 — 판이 안 열림(해 본 것: 20261204000000003-../../밖.json)',
      ],
      이번,
      { '20261204000000000-배울때.json': '{}', '20261204000000001-로그인.json': '{"적기":"pw-secret-1"}' },
      ['pw-secret-1'],
    );
    expect(넘긴근거읽기(바탕, 'CAT')).toEqual([]);
  });

  it('이어받은 근거는 이번 작성이 그 요구사항 줄을 시작 때와 같게 두면 그대로 넘기고, 보류 줄로 다시 적으면 그 줄로 다시 정하고, 보류가 아닌 줄로 변경하면 넘기지 않는다', () => {
    const 보류줄 = `CAT-REQ-001 · 보류 — 둘이 판에 못 들어감(해 본 것: ${판})`;
    const 처음 = (): string => {
      const 바탕 = 새자리();
      한작성(바탕, [], [보류줄], new Set([판]), { [판]: '{}' });
      return 바탕;
    };
    const 넘겨보기 = (바탕: string, 시작: string[], 끝: string[]) => {
      한작성(바탕, 시작, 끝, new Set());
      return 넘긴근거읽기(바탕, 'CAT').map((x) => x.요구.join());
    };
    const 바탕 = 처음();
    expect(넘겨보기(바탕, [], [])).toEqual(['CAT-REQ-001']);
    expect(넘겨보기(바탕, ['CAT-REQ-001 · 기획서'], ['CAT-REQ-001 · 기획서', 'CAT-REQ-002 · 기획서'])).toEqual(['CAT-REQ-001']);
    expect(넘겨보기(바탕, [보류줄], [보류줄])).toEqual(['CAT-REQ-001']);
    expect(넘겨보기(바탕, [], [`CAT-REQ-001 · 보류 — 둘이 판에 못 들어감(해 본 것: ${판} · 앞 작성 기록)`])).toEqual(['CAT-REQ-001']);
    expect(넘겨보기(바탕, [보류줄], ['CAT-REQ-001 · 기획서'])).toEqual([]);
    expect(넘겨보기(처음(), [], ['CAT-REQ-001 · 보류 — 다른 이유(해 본 것: 20261204000000009-배울때.json)'])).toEqual([]);
  });

  it('1MB 를 넘는 판 기록도 게임 파일 이어받기 상한(2MB)까지는 넘긴다', () => {
    const 바탕 = 새자리();
    const 긴 = '20261204000000005-긴판.json';
    한작성(바탕, [], [`CAT-REQ-001 · 보류 — 둘이 판에 못 들어감(해 본 것: ${긴})`], new Set([긴]), { [긴]: `{"t":"${'1'.repeat(1_500_000)}"}` });
    expect(넘긴근거읽기(바탕, 'CAT').map((x) => x.기록.map((r) => r.이름))).toEqual([[긴]]);
  });

  it('저장 크기는 UTF-8 바이트로 재서 상한을 넘으면 뒤쪽 근거부터 뺀다', () => {
    const 근거 = (n: number) => ({ 요구: [`CAT-REQ-00${String(n)}`], 기획서: 'h', 빌드: '59', 사유: '가'.repeat(100), 기록: [] });
    const 목록 = [근거(1), 근거(2), 근거(3)];
    const 하나 = Buffer.byteLength(JSON.stringify(근거(1)));
    expect(JSON.stringify(목록).length).toBeLessThanOrEqual(2 * 하나 + 3);
    expect(바이트상한까지(목록, 2 * 하나 + 3)).toEqual([근거(1), 근거(2)]);
    expect(바이트상한까지(목록, 3 * 하나 + 4)).toEqual(목록);
  });

  it('같은 이름의 기록이 이미 있으면(이어하기) 그대로 둔다', () => {
    const 바탕 = 새자리();
    const 앞 = 한작성(바탕, [], [`CAT-REQ-001 · 보류 — 둘이 판에 못 들어감(해 본 것: ${판})`], new Set([판]), { [판]: '{"앞":1}' });
    writeFileSync(join(앞.자료, 'game-play', 판), '{"이어하기":1}');
    expect(근거이어받기(재료(바탕, 앞), null).넘김.이어받은).toHaveLength(1);
    expect(readFileSync(join(앞.자료, 'game-play', 판), 'utf8')).toBe('{"이어하기":1}');
  });
});
