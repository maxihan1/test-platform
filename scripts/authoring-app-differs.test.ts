// 기획서와 다름 표시 검사 — 표시 파일 읽기 · 이번 대상 케이스로 옮기기(프로시저 · 옛 꼴 · 보류) · 안내 줄
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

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

  it('프로시저는 든 케이스 번호로, 옛 꼴 파일은 파일 이름으로 이번 대상에서 찾는다', () => {
    expect(다름케이스들(new Set(['MTA-FN-002', 'MTA-FN-050', 'MTA-FN-999']), 대상, 목록, 보류없음)).toEqual([
      { 파일: 'm/MTA-TP-001.spec.ts', tcId: 'MTA-FN-002', 오류: '기획서와 다름 표시' },
      { 파일: 'm/MTA-FN-050.spec.ts', tcId: null, 오류: '기획서와 다름 표시' },
    ]);
    expect(다름케이스들(new Set(), 대상, 목록, 보류없음)).toEqual([]);
  });

  it('이번 대상이 아닌 파일 · 보류로 돌린 케이스는 안 센다', () => {
    const 보류 = (f: string) => new Set(f === 'm/MTA-TP-001.spec.ts' ? ['MTA-FN-002'] : ['MTA-FN-050']);
    expect(다름케이스들(new Set(['MTA-FN-002', 'MTA-FN-050']), 대상, 목록, 보류)).toEqual([]);
    expect(다름케이스들(new Set(['MTA-FN-002']), {}, 목록, 보류없음)).toEqual([]);
  });
});

describe('다름말', () => {
  it('건수와 표시 파일을 한 줄로 알린다', () => {
    expect(다름말(2, '/w/gate3')).toBe('기획서와 다름 2건은 끝 회차까지 다시 실행하지 않는다 — /w/gate3/spec-differs.txt (표시를 취소하려면 그 줄을 지운다)');
  });
});
