// 관문 0 의 설계 줄 검사 — check:ledger --agent 가 찍는 줄과 막힘 여부
import { describe, expect, it } from 'vitest';

import { 설계관문 } from './authoring-design-gate.js';
import { 지문내기 } from './authoring-ledger.js';
import { tcId별글 } from './authoring-ledger-verdict.js';

const 문장 = '아이디는 4자 이상이다';
const 원장 = [{ 번호: 'REQ-A-1', 문장 }];
const 표 = (줄들: string[]) =>
  ['## 요구사항', '', '| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |', '|---|---|---|---|---|---|---|---|---|', ...줄들, ''].join('\n');
const 칸줄 = (축: string, 항목: string, tcId: string) => `| 1 | ${축} | ${항목} | 전 | 조 | 결 | REQ-A-1 | ${tcId} | 2026-11-30 |`;
const 하한 = (번호: string, 값: string) => ({ 번호, 축: '경계', 기법: '경계값 분석', 값, 한도대상: '아이디', 한도방향: '하한', 한도수: '4자' });
const 설계글 = JSON.stringify({ 요구: [{ 번호: 'REQ-A-1', 지문: 지문내기(문장), 항목: [하한('B1', '3자'), 하한('B2', '4자')], 거절: [] }] });
const 케이스 = (tcId: string) => `export const spec = defineCase({\n  tcId: '${tcId}',\n  name: 'n',\n  techniques: ['경계값 분석'],\n});\n`;
const 입력 = { 원장, 제외번호: new Set<string>(), 기준줄: [] };

describe('설계관문', () => {
  it('설계 · 커버리지 · 기법이 맞으면 요약 한 줄만 찍고 막지 않는다', () => {
    const r = 설계관문({ ...입력, 표글: 표([칸줄('경계', 'B1', 'X-FN-001'), 칸줄('경계', 'B2', 'X-FN-002')]), 설계글, 케이스글: tcId별글([케이스('X-FN-001'), 케이스('X-FN-002')]) });
    expect(r).toEqual({ 줄: ['설계: 요구 1 중 항목 2(정상 0 · 경계 2 · 예외 0) · 거절 0'], 막힘: false });
  });

  it('design.json 이 없으면 설계 형식 오류 줄을 찍고 막는다', () => {
    const r = 설계관문({ ...입력, 표글: 표([칸줄('경계', '', 'X-FN-001')]), 설계글: null });
    expect(r.막힘).toBe(true);
    expect(r.줄[1]).toMatch(/^설계 형식 오류: 설계 없음 — 요구 1개/);
  });

  it('커버리지 줄을 `커버리지: <요구> <항목> — <무엇>` 형태로 찍고 막는다', () => {
    const r = 설계관문({ ...입력, 표글: 표([칸줄('경계', 'B1', 'X-FN-001')]), 설계글 });
    expect(r.줄).toContain('커버리지: REQ-A-1 B2 — 케이스가 없다(경계 「4자」). 줄을 더하고 항목 열에 B2 를 적는다');
    expect(r.막힘).toBe(true);
  });

  it('케이스 글을 주면 기법 어긋남도 찍고 막는다 — 안 주면(--tests 없음) 기법은 안 본다', () => {
    const 표글 = 표([칸줄('경계', 'B1', 'X-FN-001'), 칸줄('경계', 'B2', 'X-FN-002')]);
    const 없는기법 = `export const spec = defineCase({\n  tcId: 'X-FN-002',\n  name: 'n',\n});\n`;
    const r = 설계관문({ ...입력, 표글, 설계글, 케이스글: tcId별글([케이스('X-FN-001'), 없는기법]) });
    expect(r.줄).toContain('기법 어긋남: X-FN-002 — 「경계값 분석」이어야 한다(지금 「없음」)');
    expect(r.막힘).toBe(true);
    expect(설계관문({ ...입력, 표글, 설계글 }).막힘).toBe(false);
  });

  it('원장 사본의 기준 설계와 지문이 같은 요구의 설계가 다르면 형식 오류로 막는다', () => {
    const 기준설계 = { 요구: [{ 번호: 'REQ-A-1', 지문: 지문내기(문장), 항목: [{ 번호: 'N1', 축: '정상', 값: '된다' }], 거절: [] }] };
    const r = 설계관문({ ...입력, 표글: 표([칸줄('경계', 'B1', 'X-FN-001'), 칸줄('경계', 'B2', 'X-FN-002')]), 설계글, 기준설계 });
    expect(r.줄).toContain('설계 형식 오류: REQ-A-1 — 지문이 같은 요구의 설계는 바꾸지 않는다 — 사람이 design.json 을 고쳐 병합한다');
    expect(r.막힘).toBe(true);
  });

  it('깨진 기준 설계는 형식 오류로 막는다 — 없는 것으로 치지 않는다', () => {
    const r = 설계관문({ ...입력, 표글: 표([칸줄('경계', 'B1', 'X-FN-001'), 칸줄('경계', 'B2', 'X-FN-002')]), 설계글, 기준설계: { 요구: 'x' } });
    expect(r.줄.some((m) => m.startsWith('설계 형식 오류: 기준 설계 '))).toBe(true);
    expect(r.막힘).toBe(true);
  });
});
