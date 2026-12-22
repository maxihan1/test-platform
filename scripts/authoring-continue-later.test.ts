// [다음에 작성]으로 넘긴 케이스를 tcId 로 이어받는지 본다. 같은 요구사항에 다른 케이스가 있어도 넘긴 케이스가 누락되지 않아야 한다 (작성-요구사항.md "남은 요구로 이어 작성" · D6)
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { 넘긴케이스들, 다시쓸남음, 이어작성막힘, 이어작성절 } from './authoring-continue.js';
import { 요구줄들 } from './authoring-ledger-check.js';
import { 기준결정만들기, 원장과남은번호 } from './authoring-ledger-io.js';
import { 다시쓸남음사유, 원장판정 } from './authoring-ledger-verdict.js';
import { 칸번호 } from './authoring-slots.js';

const 표 = (요구줄: string[]) =>
  ['## 요구사항', '', '| 요구 | 축 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |', '|---|---|---|---|---|---|---|---|', ...요구줄, '', '## 제외', '', '| 요구 | 종류 | 사유 |', '|---|---|---|', ''].join('\n');
const 줄 = (출처: string, tcId: string, 축 = '정상') => `| 1 | ${축} | 전 | 조 | 결 | ${출처} | ${tcId} | 2026-12-01 |`;
const 케이스 = (tc: string) => `export const spec = defineCase({ tcId: '${tc}', name: 'n' });`;
const 항목 = (n: number) => ({ reqId: `X-REQ-${String(n).padStart(3, '0')}`, feature: '가입', text: `요구 ${String(n)}`, basis: [{ from: 'a.docx', quote: `요구 ${String(n)}` }], status: 'CONFIRMED' as const });

// X-REQ-002 는 기능 케이스 X-FN-005 가 커버하고, 같은 요구사항의 X-FN-004 는 [다음에 작성]으로 넘겨 반영 때 "제거함(X-FN-004)" 줄이 됐다
const 기준표 = 표([줄('X-REQ-001', 'X-FN-001'), 줄('X-REQ-002', 'X-FN-005'), 줄('X-REQ-002 · 보류 — 관리자 화면이 아직 없다', '제거함(X-FN-004)')]);
const 기준파일: Record<string, string> = { 'docs/cases/X.md': 기준표, 'tests/x/a.spec.ts': 케이스('X-FN-001'), 'tests/x/b.spec.ts': 케이스('X-FN-005') };
const 깃만들기 = (파일들: Record<string, string>) => (인자: string[]) => {
  if (인자[0] === 'ls-tree') return { ok: true, 낸것: Object.keys(파일들).map((f) => `${f}\0`).join('') };
  const 경로 = (인자[1] ?? '').split(':')[1] ?? '';
  return 경로 in 파일들 ? { ok: true, 낸것: 파일들[경로] ?? '' } : { ok: false, 낸것: '', 이유: '없음' };
};
const 깃 = 깃만들기(기준파일);
const 원장 = { 항목: ['X-REQ-001', 'X-REQ-002'].map((번호) => ({ 번호, 자료: 'a', 지문: '0000000000000000' })), 가족: { 'X-REQ': 2 }, 모드: { a: '번호' as const }, 경고: [], 빠진자료: [], 형태: { a: '.md/그대로' } };
const 기준쓰인 = new Set(['X-FN-001', 'X-FN-004', 'X-FN-005']);
const 넘긴 = [{ tcId: 'X-FN-004', 번호들: ['X-REQ-002'] }];
const 다시쓴표 = 표([줄('X-REQ-001', 'X-FN-001'), 줄('X-REQ-002', 'X-FN-005'), 줄('X-REQ-002', 'X-FN-020')]);
const tc = (r: readonly { tcId: string }[]) => r.map((k) => k.tcId);

describe('원장과남은번호: 넘긴 케이스는 요구사항 번호가 아니라 tcId 로 맡긴다', () => {
  it('같은 요구사항에 다른 활성 케이스가 있어도 넘긴 tcId 는 다시 쓸 케이스로 남는다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'continue-later-'));
    try {
      const r = 원장과남은번호({ 계획: [], 자료폴더: 폴더, 깃, 기준: 'abc', 서비스: 'X', 폴더: 'x', 이어작성원본: 16227, 다시쓸: ['X-FN-004'], 지금: [항목(1), 항목(2)], 옮긴다: false });
      if ('막힘' in r) throw new Error(r.막힘);
      expect(r.이어작성).toEqual({ 원본: 16227, 남은: [], 다시쓸: ['X-FN-004'], 다시쓸번호: ['X-REQ-002'], 사본: join(폴더, 'continue.json') });
      expect(JSON.parse(readFileSync(join(폴더, 'continue.json'), 'utf8'))).toEqual({ 원본: 16227, 남은: [], 다시쓸: ['X-FN-004'] });
    } finally {
      rmSync(폴더, { recursive: true, force: true });
    }
  });
});

describe('기준결정만들기: 다시 쓴 줄은 같은 요구사항의 기존 케이스 번호를 물려받지 않는다', () => {
  it('넘긴 케이스 줄을 새 줄로 다시 쓰면 기존 케이스(X-FN-005)도 넘긴 번호(X-FN-004)도 아닌 새 번호를 받는다', () => {
    const 원장항목 = [{ 번호: 'X-REQ-001' }, { 번호: 'X-REQ-002' }];
    const 기준 = 기준결정만들기({ 표글: 기준표, 있는케이스: new Set(['X-FN-001', 'X-FN-005']), 접두사: 'X', 다시쓸케이스: new Set(['X-FN-004']) }, 원장항목);
    if (기준.칸재료 === null) throw new Error('칸 재료가 없다');
    const 다시쓴표 = 표([줄('X-REQ-001', 'X-FN-001'), 줄('X-REQ-002', 'X-FN-005'), 줄('X-REQ-002', '')]);
    const 새번호 = 칸번호(원장항목, 요구줄들(다시쓴표), 기준.칸재료).기대.get(2);
    expect(새번호).toMatch(/^X-FN-\d{3}$/);
    expect(['X-FN-004', 'X-FN-005']).not.toContain(새번호);
  });
});

describe('넘긴케이스들', () => {
  it('넘긴 tcId 의 "제거함" 줄을 모아 번호를 합치고, 기준 표에 줄이 없는 tcId 는 없음에 둔다', () => {
    const 여러줄 = 표([줄('X-REQ-001', '제거함(X-UI-001)', 'UI'), 줄('X-REQ-002 · 보류 — 시간', '제거함(X-FN-004)'), 줄('X-REQ-003 · 보류 — 시간', '제거함(X-FN-004)'), 줄('X-REQ-003', '제거함(X-FN-007)')]);
    expect(넘긴케이스들(여러줄, new Set(['X-FN-004', 'X-FN-009']))).toEqual({ 있음: [{ tcId: 'X-FN-004', 번호들: ['X-REQ-002', 'X-REQ-003'] }], 없음: ['X-FN-009'] });
  });

  it('지금 기획서에 없는 번호는 빼고, 남는 번호가 없으면 다시 쓸 수 없는 것으로 둔다', () => {
    const 여러줄 = 표([줄('X-REQ-002 · 보류 — 시간', '제거함(X-FN-004)'), 줄('X-REQ-003 · 보류 — 시간', '제거함(X-FN-004)'), 줄('X-REQ-009 · 보류 — 시간', '제거함(X-FN-007)')]);
    expect(넘긴케이스들(여러줄, new Set(['X-FN-004', 'X-FN-007']), new Set(['X-REQ-001', 'X-REQ-002']))).toEqual({ 있음: [{ tcId: 'X-FN-004', 번호들: ['X-REQ-002'] }], 없음: ['X-FN-007'] });
  });
});

describe('다시쓸남음: 넘긴 케이스를 새 번호의 케이스 줄로 다시 썼는지 본다', () => {
  it('"제거함" 줄이 남았으면 남은 것이다', () => {
    expect(tc(다시쓸남음(기준표, 넘긴, 기준쓰인))).toEqual(['X-FN-004']);
  });

  it('"제거함" 줄을 새 번호 줄로 바꾸고 케이스 파일이 있으면 다 쓴 것이다', () => {
    expect(다시쓸남음(다시쓴표, 넘긴, 기준쓰인, new Set(['X-FN-001', 'X-FN-005', 'X-FN-020']))).toEqual([]);
  });

  it('줄만 지웠거나, 기존 번호 · 넘긴 번호를 다시 썼거나, 케이스 파일이 없으면 남은 것이다. 같은 요구사항의 기존 케이스가 커버해도 다시 쓴 것이 아니다', () => {
    expect(tc(다시쓸남음(표([줄('X-REQ-001', 'X-FN-001'), 줄('X-REQ-002', 'X-FN-005')]), 넘긴, 기준쓰인))).toEqual(['X-FN-004']);
    expect(tc(다시쓸남음(표([줄('X-REQ-002', 'X-FN-005'), 줄('X-REQ-002', 'X-FN-005')]), 넘긴, 기준쓰인))).toEqual(['X-FN-004']);
    expect(tc(다시쓸남음(표([줄('X-REQ-002', 'X-FN-005'), 줄('X-REQ-002', 'X-FN-004')]), 넘긴, 기준쓰인))).toEqual(['X-FN-004']);
    expect(tc(다시쓸남음(다시쓴표, 넘긴, 기준쓰인, new Set(['X-FN-001', 'X-FN-005'])))).toEqual(['X-FN-004']);
  });

  it('새 케이스 줄 하나는 넘긴 케이스 하나로만 센다. 같은 요구사항 번호의 넘긴 케이스 둘을 줄 하나로 다 썼다고 치지 않는다', () => {
    const 둘 = [...넘긴, { tcId: 'X-FN-006', 번호들: ['X-REQ-002'] }];
    const 쓰인 = new Set([...기준쓰인, 'X-FN-006']);
    expect(tc(다시쓸남음(다시쓴표, 둘, 쓰인))).toEqual(['X-FN-006']);
    expect(다시쓸남음(표([줄('X-REQ-001', 'X-FN-001'), 줄('X-REQ-002', 'X-FN-005'), 줄('X-REQ-002', 'X-FN-020'), 줄('X-REQ-002', 'X-FN-021', '예외')]), 둘, 쓰인)).toEqual([]);
  });
});

describe('원장판정 · 다시쓸남음사유: 넘긴 케이스를 다 못 쓰면 업로드를 거절한다', () => {
  const 기준 = 기준결정만들기({ 표글: 기준표, 있는케이스: new Set(['X-FN-001', 'X-FN-005']), 접두사: 'X', 다시쓸케이스: new Set(['X-FN-004', 'X-FN-009']) }, 원장.항목);

  it('남은 넘긴 케이스를 PR 머리에 세고 사유로 거절한다. 기준 표에 줄이 없는 tcId 는 따로 알린다', () => {
    const 판정 = 원장판정(원장, 기준표, new Set(['X-FN-001', 'X-FN-005']), 기준);
    expect(판정.머리글).toContain('넘긴 케이스 2건 → 다시 씀 0 · 남음 1 · 다시 쓸 수 없음 1(X-FN-009)');
    expect(다시쓸남음사유(판정)).toMatch(/^\[다음에 작성\]으로 넘긴 케이스 1건을 아직 다시 쓰지 않았다\(X-FN-004\(X-REQ-002\)\)\..*줄을 지웠으면 괄호 안 요구사항 번호로 새 케이스 줄을 더한다.*\[이어서 작성\]으로 마저 쓴다$/);
  });

  it('다 다시 썼으면 거절하지 않는다', () => {
    const 판정 = 원장판정(원장, 다시쓴표, new Set(['X-FN-001', 'X-FN-005', 'X-FN-020']), 기준);
    expect(판정.머리글).toContain('넘긴 케이스 2건 → 다시 씀 1 · 남음 0');
    expect(다시쓸남음사유(판정)).toBeNull();
  });

  it('이어 작성이 아니면 줄도 사유도 없다', () => {
    const 보통 = 기준결정만들기({ 표글: 기준표, 있는케이스: new Set(['X-FN-001', 'X-FN-005']), 접두사: 'X' }, 원장.항목);
    const 판정 = 원장판정(원장, 기준표, new Set(['X-FN-001', 'X-FN-005']), 보통);
    expect(판정.머리글).not.toContain('넘긴 케이스');
    expect(다시쓸남음사유(판정)).toBeNull();
  });
});

describe('이어작성막힘 · 이어작성절: 남은 요구사항이 없어도 넘긴 케이스가 있으면 이어 작성을 띄운다', () => {
  it('넘긴 케이스가 있으면 막지 않고, 줄이 없는 넘긴 케이스만 있으면 그 tcId 를 적어 막는다', () => {
    expect(이어작성막힘(원장, [], { 다시쓸: 1, 없음: [] })).toBeNull();
    expect(이어작성막힘(원장, [], { 다시쓸: 0, 없음: ['X-FN-009'] })).toMatch(/X-FN-009 는 기준 표에 "제거함" 줄이 없거나.*다시 쓸 수 없다\. 이 요청은 폐기해도 된다$/);
  });

  it('절에 넘긴 케이스 줄을 싣고, 남은 요구사항이 없으면 그 줄은 뺀다', () => {
    const 절 = 이어작성절({ 원본: 16227, 남은: [], 다시쓸: ['X-FN-004'], 사본: '/data/continue.json' });
    expect(절).toContain('[다음에 작성]으로 넘긴 케이스 1건(표의 "제거함(tcId)" 줄을 새 번호로 다시 쓴다): X-FN-004');
    expect(절.some((l) => l.startsWith('남은 요구사항'))).toBe(false);
  });
});

describe('원장과남은번호: 넘긴 케이스가 커버할 번호는 남은 번호에서 뺀다', () => {
  it('넘긴 케이스의 번호를 커버하는 케이스가 없어도 남은 번호에 겹쳐 싣지 않는다. 같은 요구사항에 케이스가 둘 생긴다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'continue-later-'));
    try {
      const 혼자표 = 표([줄('X-REQ-001', 'X-FN-001'), 줄('X-REQ-002 · 보류 — 시간', '제거함(X-FN-004)')]);
      const r = 원장과남은번호({ 계획: [], 자료폴더: 폴더, 깃: 깃만들기({ 'docs/cases/X.md': 혼자표, 'tests/x/a.spec.ts': 케이스('X-FN-001') }), 기준: 'abc', 서비스: 'X', 폴더: 'x', 이어작성원본: 16227, 다시쓸: ['X-FN-004'], 지금: [항목(1), 항목(2), 항목(3)], 옮긴다: false });
      if ('막힘' in r) throw new Error(r.막힘);
      expect(r.이어작성?.남은).toEqual(['X-REQ-003']);
      expect(r.이어작성?.다시쓸).toEqual(['X-FN-004']);
      expect(JSON.parse(readFileSync(join(폴더, 'ledger.json'), 'utf8')).다시쓸).toEqual([{ tcId: 'X-FN-004', 번호들: ['X-REQ-002'] }]);
    } finally {
      rmSync(폴더, { recursive: true, force: true });
    }
  });
});
