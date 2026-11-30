// 케이스 영역 목록 흐름 검사 — 영역 번호 판정 · result.caseAreas 계산 · PR 머리 영역 줄
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 영역결과, 영역결과읽기, 영역머리줄, 영역목록읽기, 영역싣나, 영역싣는손, 영역재료만들기, 재료에영역싣기 } from './authoring-areas.js';
import type { 얼린설계 } from './authoring-design-ai-types.js';
import type { 칸재료 } from './authoring-slots.js';

const 설계 = (영역들: (string | undefined)[], 지문 = 'a'): 얼린설계 => ({ 요구: 영역들.map((영역, i) => ({ 번호: `R-${String(i + 1)}`, 지문, ...(영역 === undefined ? {} : { 영역 }), 항목: [], 거절: [] })) });

describe('영역목록읽기', () => {
  it('코드 형식 · 이름 길이 · 겹침 · 상한을 서버와 같이 본다', () => {
    expect(영역목록읽기([{ code: 'PLANT', name: ' 식물 ' }]).목록).toEqual([{ code: 'PLANT', name: '식물' }]);
    expect(영역목록읽기([{ code: 'FN', name: 'x' }]).오류).toHaveLength(1);
    expect(영역목록읽기([{ code: 'ab', name: 'x' }]).오류).toHaveLength(1);
    expect(영역목록읽기([{ code: 'PLANT', name: '' }]).오류).toHaveLength(1);
    expect(영역목록읽기([{ code: 'PLANT', name: 'a'.repeat(41) }]).오류).toHaveLength(1);
    expect(영역목록읽기([{ code: 'PLANT', name: 'a' }, { code: 'PLANT', name: 'b' }]).오류).toEqual(['영역 코드 PLANT 가 겹친다']);
    expect(영역목록읽기(Array.from({ length: 51 }, (_, i) => ({ code: `A${String(i).padStart(2, '0')}`, name: 'x' }))).오류[0]).toContain('50줄');
    expect(영역목록읽기({}).오류).toHaveLength(1);
  });
});

describe('영역재료만들기', () => {
  const 원장 = [{ 번호: 'R-1', 지문: 'a' }, { 번호: 'R-2', 지문: 'b' }];
  const 만들기 = (덧: Partial<Parameters<typeof 영역재료만들기>[0]>) => 영역재료만들기({ 기준설계: null, 원장, 영역목록: [], 기준케이스수: 5, ...덧 });

  it('케이스가 있고 영역 목록 · 기준 영역 코드가 없으면 옛 애플리케이션이다', () => {
    expect(만들기({}).영역번호).toBe(false);
  });
  it('영역 목록이 있거나 기준 설계에 영역 코드가 있으면 영역 번호다', () => {
    expect(만들기({ 영역목록: [{ code: 'PLANT', name: '식물' }] }).영역번호).toBe(true);
    expect(만들기({ 기준설계: 설계(['PLANT']) }).영역번호).toBe(true);
  });
  it('영역 목록이 비고 기준 테스트 폴더에 케이스가 없으면 이번에 영역을 정한다', () => {
    expect(만들기({ 기준케이스수: 0 }).영역번호).toBe(true);
  });
  it('지문이 달라진 요구만 바뀐 요구다', () => {
    const 기준설계: 얼린설계 = { 요구: [{ 번호: 'R-1', 지문: 'a', 항목: [], 거절: [] }, { 번호: 'R-2', 지문: 'old', 항목: [], 거절: [] }] };
    expect(만들기({ 기준설계 }).바뀐요구).toEqual(['R-2']);
  });
});

describe('재료에영역싣기', () => {
  const 재료: 칸재료 = { 접두사: 'P', 기준줄: [], 칸: {}, 쓰인: [] };
  it('영역 번호일 때만 요구 영역을 싣는다', () => {
    expect(재료에영역싣기(재료, 설계(['PLANT', undefined]))).toBe(재료);
    expect(재료에영역싣기({ ...재료, 영역번호: true }, 설계(['PLANT', undefined])).요구영역).toEqual({ 'R-1': 'PLANT' });
  });
});

describe('영역결과', () => {
  const 기존 = [{ code: 'PLANT', name: '식물' }];
  it('설계가 쓴 영역 가운데 기존 목록에 없는 것만 이름과 함께 싣는다', () => {
    const r = 영역결과(설계(['PLANT', 'WAVE', 'WAVE']), [{ code: 'WAVE', name: '웨이브' }, { code: 'PLANT', name: '식물' }], 기존);
    expect(r).toEqual({ 새: [{ code: 'WAVE', name: '웨이브' }], 문제: [], 알림: [] });
  });
  it('새 영역이 없으면 이름 파일이 없어도 문제가 아니다', () => {
    expect(영역결과(설계(['PLANT']), undefined, 기존)).toEqual({ 새: [], 문제: [], 알림: [] });
    expect(영역결과(null, undefined, [])).toEqual({ 새: [], 문제: [], 알림: [] });
  });
  it('이름 파일이 없거나 이름을 빠뜨리면 그 영역은 싣지 않고 문제로 남긴다', () => {
    expect(영역결과(설계(['WAVE']), undefined, 기존).문제).toHaveLength(1);
    const r = 영역결과(설계(['WAVE', 'HP']), [{ code: 'WAVE', name: '웨이브' }], 기존);
    expect(r.새).toEqual([{ code: 'WAVE', name: '웨이브' }]);
    expect(r.문제).toEqual(['새 영역 HP 의 이름이 out/case-areas.json 에 없다']);
  });
  it('이름 파일 형식이 틀리면 서버가 통째로 거절하니 문제로 남긴다', () => {
    const r = 영역결과(설계(['WAVE']), [{ code: 'WAVE', name: '' }], 기존);
    expect(r.새).toEqual([]);
    expect(r.문제[0]).toContain('이름은 1~40자');
  });
  it('기존과 새 영역이 50줄을 넘으면 알린다', () => {
    const 많이 = Array.from({ length: 50 }, (_, i) => ({ code: `A${String(i).padStart(2, '0')}`, name: 'x' }));
    expect(영역결과(설계(['WAVE']), [{ code: 'WAVE', name: '웨이브' }], 많이).알림).toHaveLength(1);
  });
});

describe('영역머리줄', () => {
  it('새 영역이 있으면 그 목록과 개수를 적는다', () => {
    expect(영역머리줄(true, [], [{ code: 'PLANT', name: '식물' }, { code: 'WAVE', name: '웨이브' }])).toBe('영역: PLANT 식물 · WAVE 웨이브(새로 2)');
  });
  it('영역 번호인데 새 영역이 없으면 그대로 몇 개인지 적는다', () => {
    expect(영역머리줄(true, [{ code: 'PLANT', name: '식물' }], [])).toBe('영역: 그대로 1개');
  });
  it('영역 번호가 아니면 줄이 없다', () => {
    expect(영역머리줄(false, [], [])).toBeNull();
  });
  it('스무 개를 넘으면 줄여 적는다', () => {
    const 새 = Array.from({ length: 22 }, (_, i) => ({ code: `A${String(i).padStart(2, '0')}`, name: 'x' }));
    expect(영역머리줄(true, [], 새)).toMatch(/ 외 2개\(새로 22\)$/);
  });
});

describe('영역싣는손', () => {
  const 만들기 = () => {
    const 보낸: Record<string, unknown>[] = [];
    return { 보낸, 손: { 단계: () => Promise.resolve(), 끝내기: (몸: Record<string, unknown>) => { 보낸.push(몸); return Promise.resolve(); } } };
  };
  it('DONE 일 때만 result.caseAreas 를 더한다', async () => {
    const { 보낸, 손 } = 만들기();
    const 새 = [{ code: 'WAVE', name: '웨이브' }];
    await 영역싣는손(손, () => 새).끝내기({ status: 'DONE', result: { prUrl: 'u' } });
    await 영역싣는손(손, () => 새).끝내기({ status: 'ERROR' });
    await 영역싣는손(손, () => []).끝내기({ status: 'DONE' });
    expect(보낸).toEqual([{ status: 'DONE', result: { prUrl: 'u', caseAreas: 새 } }, { status: 'ERROR' }, { status: 'DONE' }]);
  });
});

describe('영역싣나 — 서버 끝내기영역맞나가 받는 작성인가', () => {
  it('테스트 고침 · 화면이 맞음 요청이면 안 싣는다', () => {
    expect(영역싣나({ params: {} })).toBe(true);
    expect(영역싣나({})).toBe(true);
    expect(영역싣나({ params: { testFix: { issue: 1 } } })).toBe(false);
    expect(영역싣나({ params: { screenRight: [] } })).toBe(false);
  });
});

describe('영역결과읽기 — 영역 번호 애플리케이션만 새 영역을 낸다', () => {
  const 폴 = mkdtempSync(join(tmpdir(), 'area-read-'));
  afterEach(() => rmSync(폴, { recursive: true, force: true }));
  const 차리기 = () => {
    const 트리 = join(폴, 'tree');
    const 자료 = join(폴, 'assets');
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    mkdirSync(join(자료, 'out'), { recursive: true });
    writeFileSync(join(트리, 'docs', 'cases', 'X.design.json'), JSON.stringify(설계(['PLANT'])));
    writeFileSync(join(자료, 'out', 'case-areas.json'), JSON.stringify([{ code: 'PLANT', name: '식물' }]));
    return { 트리, 자료 };
  };
  it('영역 번호가 아니면 설계에 영역이 있어도 새 영역 · 문제 · 알림이 없다', () => {
    const { 트리, 자료 } = 차리기();
    expect(영역결과읽기(트리, 'X', 자료, [], false)).toEqual({ 새: [], 문제: [], 알림: [] });
    expect(영역결과읽기(트리, 'X', 자료, [], true).새).toEqual([{ code: 'PLANT', name: '식물' }]);
  });
});
