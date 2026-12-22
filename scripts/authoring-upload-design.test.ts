// 올리기 판정의 설계 막힘 — 설계 칸 빠짐 · 설계 형식 오류 · 커버리지 · 기법 어긋남이 남으면 거절 사유를 돌려준다 (작성 §3.6 「AI 구조화 설계」 「올리기 판정」)
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import type { 설계 } from './authoring-design.js';
import { 지문내기 } from './authoring-ledger.js';
import { tcId별글, 원장판정 } from './authoring-ledger-verdict.js';
import type { 얼린설계 } from './authoring-design-ai-types.js';
import type { 칸재료 } from './authoring-slots.js';
import { 설계막힘사유, 영역올리기판정 } from './authoring-upload-design.js';

const 경계설계: 설계 = { 경계: [{ 근거: '4자 이상', 값: ['3자', '4자'] }], 예외: [] };
const 문장 = '아이디는 4자 이상이다';
const 원장값 = (설?: 설계) => ({ 항목: [{ 번호: 'REQ-A-1', 자료: 'a', 문장, ...(설 === undefined ? {} : { 설계: 설 }) }], 가족: {}, 모드: {}, 경고: [], 빠진자료: [], 형태: {} });
const 재료: 칸재료 = { 접두사: 'X', 기준줄: [], 칸: {}, 쓰인: [] };
const 기준 = (c: 칸재료 | null, 기준설계?: 얼린설계 | null) => ({ 사람이뺌: new Set<string>(), 다음요청: new Set<string>(), 칸재료: c, ...(기준설계 === undefined ? {} : { 기준설계 }) });

const 표 = (줄들: string[]) =>
  ['## 요구사항', '', '| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |', '|---|---|---|---|---|---|---|---|---|', ...줄들, ''].join('\n');
const 칸줄 = (축: string, 항목: string, tcId: string) => `| 1 | ${축} | ${항목} | 전 | 조 | 결 | REQ-A-1 | ${tcId} | 2026-11-30 |`;
const 케이스 = (tcId: string, 기법줄 = '') => `export const spec = defineCase({\n  tcId: '${tcId}',\n  name: 'n',\n${기법줄}});\n`;
const 설계글 = (항목: object[], 거절: object[] = []) => JSON.stringify({ 요구: [{ 번호: 'REQ-A-1', 지문: 지문내기(문장), 항목, 거절 }] });
const 하한 = (번호: string, 값: string) => ({ 번호, 축: '경계', 기법: '경계값 분석', 값, 한도대상: '아이디', 한도방향: '하한', 한도수: '4자' });
const 좋은설계 = 설계글([{ 번호: 'N1', 축: '정상', 값: '된다' }, 하한('B1', '3자'), 하한('B2', '4자')]);
const 좋은표 = 표([칸줄('정상', 'N1', 'X-FN-001'), 칸줄('경계', 'B1', 'X-FN-002'), 칸줄('경계', 'B2', 'X-FN-003')]);
const 좋은케이스 = [케이스('X-FN-001'), 케이스('X-FN-002', "  techniques: ['경계값 분석'],\n"), 케이스('X-FN-003', "  techniques: ['경계값 분석'],\n")];
const 있음 = new Set(['X-FN-001', 'X-FN-002', 'X-FN-003']);

const 판정 = (표글: string, 글: string | null, 케이스들: string[], 설?: 설계, 기준값 = 기준(재료)) =>
  원장판정(원장값(설), 표글, 있음, 기준값, tcId별글(케이스들), 글);

describe('설계막힘사유', () => {
  it('설계 · 커버리지 · 기법이 다 맞으면 막지 않는다', () => {
    const r = 판정(좋은표, 좋은설계, 좋은케이스, 경계설계);
    expect(설계막힘사유(r)).toBeNull();
    expect(r.머리글).toContain('설계: 요구 1 중 항목 3(정상 1 · 경계 2 · 예외 0) · 거절 0');
  });

  it('원장이 없거나 칸 재료가 없어 설계를 안 봤으면 막지 않는다', () => {
    expect(설계막힘사유(원장판정({ 없음: '화면만' }, 좋은표, 있음))).toBeNull();
    expect(설계막힘사유(판정(좋은표, null, 좋은케이스, 경계설계, 기준(null)))).toBeNull();
  });

  it('design.json 이 없으면 설계 없음으로 막고 사유는 고칠 일을 먼저 말한다', () => {
    const 사유 = 설계막힘사유(판정(좋은표, null, 좋은케이스));
    expect(사유).toMatch(/^설계 검사에 걸려 올리지 않는다 — 아래 1건을 고치고 /);
    expect(사유).toContain('설계 형식 오류 설계 없음 — 요구 1개의 설계가 없다');
    expect(사유).toContain('npm run ledger:design -- 얼리기');
  });

  it('정규식이 잡은 경계 축에 설계 항목도 거절도 없으면 설계 칸 빠짐으로 막는다', () => {
    const 사유 = 설계막힘사유(판정(표([칸줄('정상', 'N1', 'X-FN-001')]), 설계글([{ 번호: 'N1', 축: '정상', 값: '된다' }]), [케이스('X-FN-001')], 경계설계));
    expect(사유).toContain('설계 칸 빠짐 REQ-A-1 경계');
  });

  it('항목에 케이스가 없거나 항목 열이 비면 커버리지로 막는다', () => {
    const 사유 = 설계막힘사유(판정(표([칸줄('정상', 'N1', 'X-FN-001'), 칸줄('경계', '', 'X-FN-002')]), 좋은설계, 좋은케이스));
    expect(사유).toContain('커버리지 REQ-A-1 B1 — 케이스가 없다');
    expect(사유).toContain('커버리지 REQ-A-1 — 경계 줄(X-FN-002)의 항목 열이 비었다');
  });

  it('케이스의 techniques 가 항목 기법과 다르면 기법 어긋남으로 막는다', () => {
    const 사유 = 설계막힘사유(판정(좋은표, 좋은설계, [케이스('X-FN-001'), 케이스('X-FN-002'), 케이스('X-FN-003', "  techniques: ['경계값 분석'],\n")]));
    expect(사유).toContain('기법 어긋남 X-FN-002 — 「경계값 분석」이어야 한다(지금 「없음」)');
  });

  it('지문이 같은 요구의 설계를 기준과 다르게 내면 형식 오류로 막는다 — 자식의 말을 믿지 않는다', () => {
    const 기준설계: 얼린설계 = { 요구: [{ 번호: 'REQ-A-1', 지문: 지문내기(문장), 항목: [{ 번호: 'N1', 축: '정상', 값: '된다' }], 거절: [] }] };
    const 사유 = 설계막힘사유(판정(좋은표, 좋은설계, 좋은케이스, 경계설계, 기준(재료, 기준설계)));
    expect(사유).toContain('REQ-A-1 — 지문이 같은 요구의 설계는 바꾸지 않는다');
  });

  it('고칠 줄이 열 줄을 넘으면 앞 10줄만 싣고 나머지는 개수로 말한다', () => {
    const 사유 = 설계막힘사유(판정(표(Array.from({ length: 12 }, (_, i) => 칸줄('경계', '', `X-FN-0${String(i + 10)}`))), 좋은설계, 좋은케이스));
    const 줄들 = (사유 ?? '').split('\n');
    expect(줄들).toHaveLength(12);
    expect(줄들.at(-1)).toMatch(/^… 외 \d+줄$/);
  });
});

describe('설계막힘사유 — 영역 번호 애플리케이션', () => {
  const 영역설계 = JSON.stringify({ 요구: [{ 번호: 'REQ-A-1', 영역: 'PLANT', 지문: 지문내기(문장), 항목: [{ 번호: 'N1', 축: '정상', 값: '된다' }, 하한('B1', '3자'), 하한('B2', '4자')], 거절: [] }] });
  const 영역표 = 표([칸줄('정상', 'N1', 'X-FN-PLANT-001'), 칸줄('경계', 'B1', 'X-FN-PLANT-002'), 칸줄('경계', 'B2', 'X-FN-PLANT-003')]);
  const 영역케이스 = [케이스('X-FN-PLANT-001'), 케이스('X-FN-PLANT-002', "  techniques: ['경계값 분석'],\n"), 케이스('X-FN-PLANT-003', "  techniques: ['경계값 분석'],\n")];
  const 영역있음 = new Set(['X-FN-PLANT-001', 'X-FN-PLANT-002', 'X-FN-PLANT-003']);
  const 영역판정 = (글: string) => 원장판정(원장값(경계설계), 영역표, 영역있음, 기준({ ...재료, 영역번호: true }), tcId별글(영역케이스), 글);

  it('이번 트리의 설계에서 요구 영역을 읽어 칸 번호를 비교한다 — 영역 번호 줄이 어긋남이 아니다', () => {
    const r = 영역판정(영역설계);
    expect('대조' in r && r.대조.칸어긋남).toEqual([]);
    expect(설계막힘사유(r)).toBeNull();
  });

  it('설계에 영역이 없으면 칸 번호가 어긋난다', () => {
    const r = 영역판정(좋은설계);
    expect('대조' in r && r.대조.칸어긋남.length).toBeGreaterThan(0);
  });
});

describe('영역올리기판정 — 새 영역의 이름 파일', () => {
  const 폴 = mkdtempSync(join(tmpdir(), 'area-upload-'));
  afterEach(() => rmSync(폴, { recursive: true, force: true }));
  const 차리기 = (영역: string | undefined, 이름?: unknown) => {
    const 트리 = join(폴, 'tree');
    const 자료 = join(폴, 'assets');
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    mkdirSync(join(자료, 'out'), { recursive: true });
    writeFileSync(join(트리, 'docs', 'cases', 'X.design.json'), JSON.stringify({ 요구: [{ 번호: 'REQ-A-1', 지문: 'a', ...(영역 === undefined ? {} : { 영역 }), 항목: [], 거절: [] }] }));
    if (이름 !== undefined) writeFileSync(join(자료, 'out', 'case-areas.json'), JSON.stringify(이름));
    return { 트리, 자료 };
  };

  it('새 영역의 이름이 있으면 영역 머리 줄을 싣고 막지 않는다', () => {
    const r = 영역올리기판정({ 영역번호: true, 서비스: 'X', 기존: [], ...차리기('PLANT', [{ code: 'PLANT', name: '식물' }]) });
    expect(r).toEqual({ 줄: ['영역: PLANT 식물(새로 1)'], 막힘: null });
  });

  it('영역 번호 애플리케이션인데 새 영역의 이름이 빠졌으면 올리지 않는다', () => {
    const r = 영역올리기판정({ 영역번호: true, 서비스: 'X', 기존: [], ...차리기('PLANT') });
    expect(r.막힘).toContain('out/case-areas.json');
    expect(r.줄.join('\n')).toContain('새 영역 PLANT 의 이름 파일');
  });

  it('영역 번호가 아니면 새 영역을 안 센다 — 줄도 막힘도 없다', () => {
    const r = 영역올리기판정({ 영역번호: false, 서비스: 'X', 기존: [], ...차리기('PLANT') });
    expect(r).toEqual({ 줄: [], 막힘: null });
  });

  it('기존 영역에 새 영역을 더하면 50줄을 넘을 때 올리지 않는다 — 새 코드가 main 설계에 남아 병합마다 같은 한도에 걸린다', () => {
    const 기존 = Array.from({ length: 50 }, (_, i) => ({ code: `A${String(i).padStart(2, '0')}`, name: 'x' }));
    const r = 영역올리기판정({ 영역번호: true, 서비스: 'X', 기존, ...차리기('PLANT', [{ code: 'PLANT', name: '식물' }]) });
    expect(r.막힘).toBe('영역 목록이 50줄을 넘는다 — 기존 영역을 쓰거나 사람과 영역을 나눈다');
    expect(영역올리기판정({ 영역번호: true, 서비스: 'X', 기존: 기존.slice(1), ...차리기('PLANT', [{ code: 'PLANT', name: '식물' }]) }).막힘).toBeNull();
  });

  it('기존 영역만 쓰면 개수만 알린다', () => {
    const r = 영역올리기판정({ 영역번호: true, 서비스: 'X', 기존: [{ code: 'PLANT', name: '식물' }], ...차리기('PLANT') });
    expect(r).toEqual({ 줄: ['영역: 그대로 1개'], 막힘: null });
  });

  it('main 설계에 이미 있는 코드는 목록에 없어도 새 영역이 아니다. 이름 없이 코드로 두고 50줄 셈에도 안 넣는다 (AFX D10)', () => {
    const 기존 = Array.from({ length: 50 }, (_, i) => ({ code: `A${String(i).padStart(2, '0')}`, name: 'x' }));
    const 기준설계 = { 요구: [{ 번호: 'REQ-A-1', 지문: 'a', 영역: 'PLANT', 항목: [], 거절: [] }] };
    expect(영역올리기판정({ 영역번호: true, 서비스: 'X', 기존, 기준설계, ...차리기('PLANT') })).toEqual({ 줄: ['영역: 그대로 50개'], 막힘: null });
    expect(영역올리기판정({ 영역번호: true, 서비스: 'X', 기존, 기준설계, ...차리기('PLANT', [{ code: 'PLANT', name: '식물' }]) }).막힘).toBeNull();
  });
});
