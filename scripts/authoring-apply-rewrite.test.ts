// 기획서대로 다시 쓰기(params.specRewrite) 요청의 읽기 · 반영 계획 · 프롬프트 · PR 머리 줄 검사 (도메인/작성 §3.6)
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { PrdItem } from '@platform/kit/types';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { 구간, 선언, 프로시저글 } from '../apps/admin/src/catalog/procedure-fixture.js';
import { type 반영계획, 반영뒤줄, 반영요청인가, 반영절 } from './authoring-apply.js';
import { 고칠프로시저들, 다시쓰기막힘, 다시쓰기요청읽기 } from './authoring-apply-proc.js';
import { 탐색하나 } from './authoring-explore.js';
import { 원장과남은번호 } from './authoring-ledger-io.js';

const 항목 = (번호: number, text: string): PrdItem => ({ reqId: `XQ-REQ-00${String(번호)}`, feature: '글쓰기', text, basis: [{ from: '기획서.docx', quote: text }], status: 'CONFIRMED' });
const 줄 = (tcId칸: string, 출처: string) => `| 1 | 정상 | 전 | 조 | 결 | ${출처} | ${tcId칸} | 2026-11-25 |`;
const 표 = (줄들: string[]) => ['## 요구사항', '', '| 요구 | 축 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |', '|---|---|---|---|---|---|---|---|', ...줄들, ''].join('\n');
const main표 = 표([줄('XQ-FN-101', 'XQ-REQ-001'), 줄('XQ-FN-102', 'XQ-REQ-002'), 줄('XQ-FN-900', 'XQ-REQ-003')]);
const 프로시저 = 프로시저글(구간('본문없음', '본문없음 확인') + 구간('글자수초과', '글자수초과 확인'), { cases: '[본문없음, 글자수초과]', 선언들: 선언('본문없음', 'XQ-FN-101') + 선언('글자수초과', 'XQ-FN-102') });
const 단일 = `import { defineCase } from '@platform/kit';\n${선언('단독', 'XQ-FN-900')}`;
const 빈계획 = { 기준판: 1, 지금판: 1, 다시씀: [], 새항목: [], 지움: [] } satisfies 반영계획;
const 기준 = [{ 파일: 'tests/xq/XQ-TP-001.spec.ts', procId: 'XQ-TP-001', 케이스: ['XQ-FN-101', 'XQ-FN-102'] }];

describe('다시쓰기요청읽기', () => {
  it('params.specRewrite.cases 를 읽는다 — after 는 무시, 칸이 없으면 undefined, 모양이 틀리면 null', () => {
    expect(다시쓰기요청읽기({ params: { specRewrite: { cases: ['XQ-FN-101', 'XQ-FN-101', 'XQ-FN-900'], after: [3] } } })).toEqual(['XQ-FN-101', 'XQ-FN-900']);
    expect(다시쓰기요청읽기({ params: { prdApply: true } })).toBeUndefined();
    for (const specRewrite of [null, {}, { cases: [] }, { cases: [1] }, { cases: ['XQ FN'] }]) expect(다시쓰기요청읽기({ params: { specRewrite } })).toBeNull();
  });

  it('자료 없이 도는 반영 요청이고 게임 탐색은 하지 않는다', () => {
    const 것 = { params: { specRewrite: { cases: ['XQ-FN-101'], after: [] } } };
    expect(반영요청인가(것)).toBe(true);
    expect(탐색하나(것, true)).toBe(false);
  });
});

describe('고칠프로시저들 · 다시쓰기막힘', () => {
  it('다시 쓸 케이스가 든 프로시저를 고칠로 낸다 — 프로시저 밖 케이스는 안 든다', () => {
    expect(고칠프로시저들({ ...빈계획, 다시쓰기: ['XQ-FN-102', 'XQ-FN-900'] }, 기준)).toEqual([{ ...기준[0], 고칠: ['XQ-FN-102'], 지울: [] }]);
  });

  it('고칠 프로시저도 프로시저 밖 케이스도 없으면 자식을 안 띄운다', () => {
    expect(다시쓰기막힘({ ...빈계획, 다시쓰기: ['XQ-FN-999'] })).toContain('다시 쓸 케이스가 main 에 없다');
    expect(다시쓰기막힘({ ...빈계획, 다시쓰기: ['XQ-FN-900'], 다시쓰기단독: ['XQ-FN-900'] })).toBeNull();
    expect(다시쓰기막힘(빈계획)).toBeNull();
  });
});

describe('원장과남은번호 — 기획서대로 다시 쓰기', () => {
  let 폴더 = '';
  beforeEach(() => { 폴더 = mkdtempSync(join(tmpdir(), 'apply-rewrite-')); });
  afterEach(() => rmSync(폴더, { recursive: true, force: true }));

  const 깃 = (인자: string[]) => {
    if (인자[0] === 'ls-tree') return { ok: true, 낸것: 'docs/cases/XQ.md\0tests/xq/XQ-TP-001.spec.ts\0tests/xq/XQ-FN-900.spec.ts\0' };
    const 파일 = 인자[1]!;
    return { ok: true, 낸것: 파일.endsWith('.md') ? main표 : 파일.endsWith('XQ-FN-900.spec.ts') ? 단일 : 프로시저 };
  };
  const items = [항목(1, '본문을 쓴다'), 항목(2, '글을 고친다'), 항목(3, '글을 올린다')];
  const 부르기 = (다시쓰기: string[] | null) =>
    원장과남은번호({ 계획: [], 자료폴더: 폴더, 깃, 기준: 'abc', 서비스: 'XQ', 폴더: 'xq', 이어작성원본: null, 지금: items, 옮긴다: false, 반영: { 지금판: 1, 기준판: { version: 1, items }, 다시쓰기 } });

  it('계획에 다시 쓸 케이스 · 그 프로시저 · 프로시저 밖 케이스를 싣고 기준 재료에 다시 쓸 목록을 남긴다', () => {
    const r = 부르기(['XQ-FN-102', 'XQ-FN-900']);
    if ('막힘' in r) throw new Error(r.막힘);
    expect(r.반영?.계획).toEqual({ ...빈계획, 다시쓰기: ['XQ-FN-102', 'XQ-FN-900'], 다시쓰기단독: ['XQ-FN-900'], 프로시저: [{ 파일: 'tests/xq/XQ-TP-001.spec.ts', procId: 'XQ-TP-001', 케이스: ['XQ-FN-101', 'XQ-FN-102'], 고칠: ['XQ-FN-102'], 지울: [] }] });
    expect(JSON.parse(readFileSync(join(폴더, 'apply.json'), 'utf8'))).toEqual(r.반영?.계획);
    expect((JSON.parse(readFileSync(join(폴더, 'ledger-base.json'), 'utf8')) as { 기준표: { 기획서다시쓰기: string[] } }).기준표.기획서다시쓰기).toEqual(['XQ-FN-102', 'XQ-FN-900']);
  });

  it('다시 쓸 케이스가 main 에 없거나 칸 모양이 틀리면 자식을 안 띄운다', () => {
    expect(부르기(['XQ-FN-999'])).toEqual({ 막힘: expect.stringContaining('XQ-FN-999') as unknown });
    expect(부르기(null)).toEqual({ 막힘: expect.stringContaining('params.specRewrite') as unknown });
  });
});

describe('프롬프트 · PR 머리 줄 — 기획서대로 다시 쓰기', () => {
  const 계획: 반영계획 = { ...빈계획, 다시쓰기: ['XQ-FN-102', 'XQ-FN-900'], 다시쓰기단독: ['XQ-FN-900'], 프로시저: [{ ...기준[0]!, 고칠: ['XQ-FN-102'], 지울: [] }] };
  let 트리 = '';
  beforeEach(() => {
    트리 = mkdtempSync(join(tmpdir(), 'apply-rewrite-tree-'));
    mkdirSync(join(트리, 'tests', 'xq'), { recursive: true });
  });
  afterEach(() => rmSync(트리, { recursive: true, force: true }));

  it('반영 절이 다시 쓸 케이스 · 근거 규칙 · 프로시저 줄을 싣고 PRD 관리 반영이라고 하지 않는다', () => {
    const 글 = 반영절({ 계획, 사본: '/w/자료/apply.json' }).join('\n');
    expect(글).toContain('기획서대로 다시 쓰기 2건: XQ-FN-102 · XQ-FN-900');
    expect(글).toContain('근거가 없는 기대 결과는 지어내지 않는다');
    expect(글).toContain('이 요청은 표준 기획서를 수정하지 않는다');
    expect(글).toContain('apply.md §9');
    expect(글).toContain('프로시저 밖 케이스(파일 하나가 케이스 하나): XQ-FN-900');
    expect(글).toContain('XQ-TP-001');
    expect(글).not.toContain('PRD 관리');
    expect(글).not.toContain('game.md');
    expect(반영절({ 계획, 사본: '/w/자료/apply.json' }, [], true).join('\n')).toContain('게임 기대값은 요구사항 항목 값에서만');
  });

  it('PR 머리 줄 — 다 있으면 머리만, 다시 쓸 케이스나 같은 프로시저의 다른 케이스가 사라지면 경고한다', () => {
    const 머리 = '기획서대로 다시 쓰기: 2건 · 프로시저 1개(XQ-TP-001)';
    writeFileSync(join(트리, 'tests', 'xq', 'XQ-TP-001.spec.ts'), 프로시저);
    writeFileSync(join(트리, 'tests', 'xq', 'XQ-FN-900.spec.ts'), 단일);
    expect(반영뒤줄(계획, 트리, 'xq')).toEqual([머리]);
    rmSync(join(트리, 'tests', 'xq', 'XQ-FN-900.spec.ts'));
    expect(반영뒤줄(계획, 트리, 'xq')).toEqual([머리, '⚠️ 다시 쓸 케이스가 사라짐 1 — XQ-FN-900']);
    writeFileSync(join(트리, 'tests', 'xq', 'XQ-TP-001.spec.ts'), 프로시저글(구간('본문없음', '가'), { cases: '[본문없음]', 선언들: 선언('본문없음', 'XQ-FN-101') }));
    expect(반영뒤줄({ ...계획, 다시쓰기단독: [] }, 트리, 'xq')).toEqual([머리, '⚠️ 다시 쓸 케이스가 사라짐 1 — XQ-FN-102']);
  });
});
