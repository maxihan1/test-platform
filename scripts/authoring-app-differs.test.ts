// 기획서와 다름 표시 검사 — 표시 파일 읽기 · 이번 대상 케이스로 옮기기(프로시저 · 옛 꼴 · 보류) · 안내 줄
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import type { 돌린판 } from './authoring-gate3.js';
import { 다름말, 다름읽기, 다름케이스들, 다름파일 } from './authoring-app-differs.js';

let 폴더 = '';
afterEach(() => rmSync(폴더, { recursive: true, force: true }));

describe('다름읽기', () => {
  it('파일이 없으면 빈 목록이고, 줄마다 첫 단어만 tcId 로 읽는다 — 빈 줄 · 메모는 걸러 낸다', () => {
    폴더 = mkdtempSync(join(tmpdir(), 'app-differs-'));
    expect(다름읽기(폴더)).toEqual(new Set());
    writeFileSync(다름파일(폴더), 'MTA-FN-001 글자 수 한도가 다르다\n\n  MTA-FN-002  \nMTA-FN-001\n');
    expect(다름읽기(폴더)).toEqual(new Set(['MTA-FN-001', 'MTA-FN-002']));
  });
});

describe('다름케이스들', () => {
  const 대상 = { 'm/MTA-TP-001.spec.ts': 10, 'm/MTA-FN-050.spec.ts': 10 };
  const 목록 = (f: string) => (f === 'm/MTA-TP-001.spec.ts' ? ['MTA-FN-001', 'MTA-FN-002'] : null);
  const 보류없음 = () => new Set<string>();
  const 빨간판 = (시작: number, 빨강: boolean): 돌린판 => ({ 기록: `gate3-app-${시작}.json`, 시작, 느림: false, 끝: false, 상태들: [빨강 ? 'unexpected' : 'expected'], 시간들: [1], 오류: null });
  const 판들 = new Map([['m/MTA-FN-050.spec.ts', [빨간판(1, true)]]]);

  it('프로시저는 든 케이스 번호로, 옛 꼴 파일은 파일 이름으로 이번 대상에서 찾는다', () => {
    expect(다름케이스들(new Set(['MTA-FN-002', 'MTA-FN-050', 'MTA-FN-999']), 대상, 목록, 보류없음, 판들)).toEqual([
      { 파일: 'm/MTA-TP-001.spec.ts', tcId: 'MTA-FN-002', 오류: '기획서와 다름 표시' },
      { 파일: 'm/MTA-FN-050.spec.ts', tcId: null, 오류: '기획서와 다름 표시' },
    ]);
    expect(다름케이스들(new Set(), 대상, 목록, 보류없음, 판들)).toEqual([]);
  });

  it('이번 대상이 아닌 파일 · 보류로 돌린 케이스는 안 센다', () => {
    const 보류 = (f: string) => new Set(f === 'm/MTA-TP-001.spec.ts' ? ['MTA-FN-002'] : ['MTA-FN-050']);
    expect(다름케이스들(new Set(['MTA-FN-002', 'MTA-FN-050']), 대상, 목록, 보류, 판들)).toEqual([]);
    expect(다름케이스들(new Set(['MTA-FN-002']), {}, 목록, 보류없음, 판들)).toEqual([]);
  });
});

describe('다름케이스들 — 옛 꼴 파일', () => {
  const 대상 = { 'm/MTA-FN-050.spec.ts': 10 };
  const 판 = (시작: number, 빨강: boolean): 돌린판 => ({ 기록: `gate3-app-${시작}.json`, 시작, 느림: false, 끝: false, 상태들: [빨강 ? 'unexpected' : 'expected'], 시간들: [1], 오류: null });
  const 부르기 = (판들: Map<string, 돌린판[]>) => 다름케이스들(new Set(['MTA-FN-050']), 대상, () => null, () => new Set<string>(), 판들);

  it('가장 늦은 기록이 빨갈 때만 멈춘 것으로 센다 — 안 돈 파일 · 초록으로 바뀐 파일은 한 번 더 돈다', () => {
    expect(부르기(new Map())).toEqual([]);
    expect(부르기(new Map([['m/MTA-FN-050.spec.ts', [판(1, true), 판(2, false)]]]))).toEqual([]);
    expect(부르기(new Map([['m/MTA-FN-050.spec.ts', [판(1, false), 판(2, true)]]]))).toEqual([{ 파일: 'm/MTA-FN-050.spec.ts', tcId: null, 오류: '기획서와 다름 표시' }]);
  });
});

describe('다름말', () => {
  it('건수와 표시 파일을 한 줄로 알린다', () => {
    expect(다름말(2, '/w/gate3')).toBe('기획서와 다름 2건은 다시 실행하지 않는다. 그 프로시저의 최종 확인이 남았으면 한 번만 같이 실행하고 그 확인 문장 Fail 은 세지 않는다. 표시 파일: /w/gate3/spec-differs.txt (표시를 취소하려면 그 줄을 지운다)');
  });
});
