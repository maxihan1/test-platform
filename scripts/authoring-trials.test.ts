// 돌려 보기 기록을 케이스마다 세는 검사 — 바퀴 수 · 돈 횟수 · 깨짐과 값 다름 구분 · 프로시저 케이스 판정 · 가장 늦은 바퀴 판정
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BLOCKED, CASE_ATTACHMENT } from '@platform/kit/protocol';

import { 프로시저글, 정상본문 } from '../apps/admin/src/catalog/procedure-fixture.js';
import { describe, expect, it } from 'vitest';

import { type 돌린기록, 판들읽기 } from './authoring-gate3.js';
import { 받아들임거부사유 } from './authoring-accept.js';
import { 돌려보기읽기, 시도세기 } from './authoring-trials.js';

interface 시험 {
  projectName?: string;
  status: string;
  error?: string;
  첨부?: object[];
}

const 기록 = (파일들: Record<string, 시험[]>, 시작: string, 느림 = false) =>
  JSON.stringify({
    config: { workers: 1, ...(느림 ? { metadata: { slowApi: true } } : {}) },
    stats: { startTime: 시작 },
    suites: Object.entries(파일들).map(([file, 시험들]) => ({
      file,
      specs: 시험들.map((t) => ({
        tests: [
          {
            projectName: t.projectName ?? 'desktop',
            status: t.status,
            results: [
              {
                duration: 5,
                ...(t.error === undefined ? {} : { error: { message: t.error } }),
                attachments: (t.첨부 ?? []).map((a) => ({ name: CASE_ATTACHMENT, body: Buffer.from(JSON.stringify(a)).toString('base64') })),
              },
            ],
          },
        ],
      })),
    })),
  });

const 세기 = (기록들: Record<string, string>) => 시도세기(판들읽기(Object.entries(기록들).map(([이름, 글]): 돌린기록 => ({ 이름, 글 })), true)!.판들);

const 아침 = '2026-12-01T09:00:00.000Z';
const 낮 = '2026-12-01T12:00:00.000Z';

describe('돌려 보기 세기', () => {
  it('케이스마다 돈 판 수 · 통과 · 실패 · 건너뜀을 센다 — 한 기록에 3번이면 3판이다', () => {
    const 결과 = 세기({
      'gate3-final-1.json': 기록({ 'mkt/MKT-FN-001.spec.ts': [{ status: 'expected' }, { status: 'expected' }, { status: 'unexpected', error: 'Error: 타임아웃' }] }, 아침),
    });
    expect(결과.cases['MKT-FN-001']).toMatchObject({ runs: 3, pass: 2, fail: 1, blocked: 0, skipped: 0, mismatch: 0, last: 'broken' });
  });

  it('바퀴는 기록 이름에서 기기 · 폰 꼬리를 뗀 부름 수다', () => {
    const 한판 = 기록({ 'mkt/MKT-FN-001.spec.ts': [{ status: 'expected' }] }, 아침);
    const 결과 = 세기({
      'gate3-part-a-1.json': 한판,
      'gate3-final-1.json': 한판,
      'gate3-final-1-mobile.json': 한판,
      'gate3-game-2~pc1~1.json': 한판,
      'gate3-game-2~pc2~2.json': 한판,
    });
    expect(결과.rounds).toBe(3);
    expect(결과.cases['MKT-FN-001']!.runs).toBe(5);
  });

  it('기록이 없으면 바퀴 0 · 케이스 없음이다', () => {
    expect(시도세기(new Map())).toEqual({ rounds: 0, cases: {} });
  });

  it('확인 문장만 틀린 빨강은 값 다름(mismatch)으로, 예외 · 한도 초과는 깨짐으로 가른다', () => {
    const 결과 = 세기({
      'gate3-final-1.json': 기록(
        {
          'mkt/MKT-FN-001.spec.ts': [{ status: 'unexpected', error: 'Error: 검증 실패: 총액이 12,000원이다' }],
          'mkt/MKT-FN-002.spec.ts': [{ status: 'unexpected', error: 'Test timeout of 30000ms exceeded.' }],
        },
        아침,
      ),
    });
    expect(결과.cases['MKT-FN-001']).toMatchObject({ fail: 1, mismatch: 1, last: 'mismatch' });
    expect(결과.cases['MKT-FN-002']).toMatchObject({ fail: 1, mismatch: 0, last: 'broken' });
  });

  it('프로시저는 케이스 판정 첨부로 센다 — 막힘은 blocked 로', () => {
    const 첨부 = [
      { tcId: 'ARG-FN-001', status: 'PASS' },
      { tcId: 'ARG-FN-002', status: 'FAIL', error: { message: 'locator 못 찾음' } },
      { tcId: 'ARG-FN-003', status: 'FAIL', error: { message: BLOCKED }, blockedBy: 'ARG-FN-002' },
      { tcId: 'ARG-FN-004', status: 'FAIL', error: { message: '검증 실패: 레벨이 다르다' } },
    ];
    const 결과 = 세기({ 'gate3-app-1.json': 기록({ 'arg/proc.spec.ts': [{ projectName: 'android', status: 'unexpected', 첨부 }] }, 아침) });
    expect(Object.keys(결과.cases).sort()).toEqual(['ARG-FN-001', 'ARG-FN-002', 'ARG-FN-003', 'ARG-FN-004']);
    expect(결과.cases['ARG-FN-001']).toMatchObject({ runs: 1, pass: 1, last: 'pass' });
    expect(결과.cases['ARG-FN-002']).toMatchObject({ fail: 1, last: 'broken' });
    expect(결과.cases['ARG-FN-003']).toMatchObject({ blocked: 1, fail: 0, last: 'blocked' });
    expect(결과.cases['ARG-FN-004']).toMatchObject({ fail: 1, mismatch: 1, last: 'mismatch' });
  });

  it('last 는 가장 늦은 바퀴의 판정이다 — 앞 바퀴가 빨강이어도 고쳐 초록이면 pass, 같은 바퀴에서 기기가 갈리면 나쁜 쪽', () => {
    const 앞 = 기록({ 'mkt/MKT-FN-001.spec.ts': [{ status: 'unexpected', error: 'x' }], 'mkt/MKT-FN-002.spec.ts': [{ status: 'expected' }] }, 아침);
    const 뒤PC = 기록({ 'mkt/MKT-FN-001.spec.ts': [{ status: 'expected' }], 'mkt/MKT-FN-002.spec.ts': [{ status: 'expected' }] }, 낮);
    const 뒤폰 = 기록({ 'mkt/MKT-FN-002.spec.ts': [{ projectName: 'mobile', status: 'unexpected', error: 'y' }] }, 낮);
    const 결과 = 세기({ 'gate3-final-1.json': 앞, 'gate3-final-2.json': 뒤PC, 'gate3-final-2-mobile.json': 뒤폰 });
    expect(결과.cases['MKT-FN-001']).toMatchObject({ runs: 2, pass: 1, fail: 1, last: 'pass' });
    expect(결과.cases['MKT-FN-002']!.last).toBe('broken');
  });

  it('응답을 늦추지 않은 먼저 한 번은 늦춘 실행이 정한 last 를 바꾸지 않는다. 그 1번이 Pass 여도 앞 Fail 이 남고, 늦춘 실행끼리는 늦은 것이 이긴다 (AHI-F2-05)', () => {
    const 파일 = 'mkt/MKT-FN-001.spec.ts';
    const 값다름 = { status: 'unexpected', error: 'Error: 검증 실패: 금액이 49,999원이다' };
    const 먼저Pass = 세기({ 'gate3-final-1.json': 기록({ [파일]: [값다름] }, 아침, true), 'gate3-final-2.json': 기록({ [파일]: [{ status: 'expected' }] }, 낮) });
    expect(먼저Pass.cases['MKT-FN-001']).toMatchObject({ runs: 2, pass: 1, fail: 1, mismatch: 1, last: 'mismatch' });
    const 고친뒤 = 세기({ 'gate3-final-1.json': 기록({ [파일]: [값다름] }, 아침, true), 'gate3-final-5.json': 기록({ [파일]: [{ status: 'expected' }, { status: 'expected' }, { status: 'expected' }] }, 낮, true) });
    expect(고친뒤.cases['MKT-FN-001']?.last).toBe('pass');
  });

  it('프로시저 안 입력이 필요한 케이스는 옛 형태처럼 skipped 로 세어 받아들이는 기준의 돈 케이스에 안 든다', () => {
    const 첨부 = [
      ...Array.from({ length: 40 }, (_, i) => ({ tcId: `XQ-FN-${String(100 + i)}`, status: 'NA', error: { message: '보류 — 한도 금액이 기획서에 없다' } })),
      ...Array.from({ length: 9 }, (_, i) => ({ tcId: `XQ-FN-${String(200 + i)}`, status: 'FAIL', error: { message: 'TimeoutError: 요소를 못 찾았다' } })),
      { tcId: 'XQ-FN-300', status: 'PASS' },
    ];
    const 결과 = 세기({ 'gate3-app-1~A1~1.json': 기록({ 'g/XQ-TP-001.spec.ts': [{ projectName: 'android', status: 'unexpected', error: 'TimeoutError', 첨부 }] }, 아침) });
    expect(결과.cases['XQ-FN-100']).toMatchObject({ runs: 1, pass: 0, skipped: 1, last: 'skipped' });
    expect(받아들임거부사유(결과, '')).toMatch(/돈 케이스 10건 가운데 깨짐 9건/);
  });

  it('한 부름에 같은 디바이스로 다시 띄운 판(.1 · _1 · _순서 · _먼저)은 한 바퀴다 — 같은 자리는 늦은 판이 이기고 순서 확인 판은 last 를 안 바꾼다', () => {
    const 결과 = 세기({
      'gate3-app-1~A1~1.json': 기록({ 'g/G-001.spec.ts': [{ projectName: 'android', status: 'unexpected', error: '검증 실패: 맞다' }], 'g/G-002.spec.ts': [{ projectName: 'android', status: 'unexpected', error: '검증 실패: 맞다' }] }, 아침),
      'gate3-app-1.1~A1~1.json': 기록({ 'g/G-001.spec.ts': [{ projectName: 'android', status: 'expected' }] }, '2026-12-01T09:10:00.000Z'),
      'gate3-app-1.2_순서~A1~1.json': 기록({ 'g/G-002.spec.ts': [{ projectName: 'android', status: 'expected' }] }, '2026-12-01T09:20:00.000Z'),
      'gate3-app-1_1~B1~1.json': 기록({ 'g/G-003.spec.ts': [{ projectName: 'android', status: 'expected' }] }, 아침),
      'gate3-app-1.1_먼저~B1~1.json': 기록({ 'g/G-007.spec.ts': [{ projectName: 'android', status: 'expected' }] }, 아침),
    });
    expect(결과.rounds).toBe(1);
    expect(결과.cases['G-001']).toMatchObject({ runs: 2, pass: 1, fail: 1, last: 'pass' });
    expect(결과.cases['G-002']).toMatchObject({ runs: 2, pass: 1, fail: 1, last: 'mismatch' });
  });

  it('순서 확인 판에서만 돈 케이스는 그 판들의 판 끝 가운데 나쁜 쪽이 last 다. pass 로 시작해 Fail 줄에 마지막 Pass 로 보이지 않게', () => {
    const 결과 = 세기({
      'gate3-app-1~A1~1.json': 기록({ 'g/G-001.spec.ts': [{ projectName: 'android', status: 'expected' }] }, 아침),
      'gate3-app-1.1_순서~A1~1.json': 기록({ 'g/G-004.spec.ts': [{ projectName: 'android', status: 'unexpected', error: 'TimeoutError' }] }, '2026-12-01T09:10:00.000Z'),
      'gate3-app-1.2_순서~A1~1.json': 기록({ 'g/G-004.spec.ts': [{ projectName: 'android', status: 'expected' }], 'g/G-005.spec.ts': [{ projectName: 'android', status: 'unexpected', error: '검증 실패: 맞다' }] }, '2026-12-01T09:20:00.000Z'),
    });
    expect(결과.cases['G-004']).toMatchObject({ runs: 2, pass: 1, fail: 1, last: 'broken' });
    expect(결과.cases['G-005']).toMatchObject({ runs: 1, fail: 1, last: 'mismatch' });
  });

  it('순서 확인 판 하나 안에서 다시 돌아 통과로 끝나면 그 판의 끝인 pass 가 last 다', () => {
    const 결과 = 세기({ 'gate3-app-1.1_순서~A1~1.json': 기록({ 'g/G-006.spec.ts': [{ projectName: 'android', status: 'unexpected', error: 'x' }, { projectName: 'android', status: 'expected' }] }, 아침) });
    expect(결과.cases['G-006']).toMatchObject({ runs: 2, pass: 1, fail: 1, last: 'pass' });
  });

  it('케이스 목록을 아는 프로시저 판에 첨부가 하나도 없으면 그 판의 상태를 케이스마다 쓴다 — 판이 집계에서 빠지지 않게', () => {
    const 판들 = 판들읽기([{ 이름: 'gate3-app-1~A1~1.json', 글: 기록({ 'g/XQ-TP-001.spec.ts': [{ projectName: 'android', status: 'expected' }] }, 아침) }], true)!.판들;
    const 결과 = 시도세기(판들, (f) => (f === 'g/XQ-TP-001.spec.ts' ? ['XQ-FN-101', 'XQ-FN-102'] : null));
    expect(Object.keys(결과.cases)).toEqual(['XQ-FN-101', 'XQ-FN-102']);
    expect(결과.cases['XQ-FN-102']).toMatchObject({ runs: 1, pass: 1, last: 'pass' });
  });

  it('보류로 건너뛴 판은 skipped 로 센다', () => {
    const 글 = JSON.stringify({
      stats: { startTime: 아침 },
      suites: [{ file: 'mkt/MKT-FN-009.spec.ts', specs: [{ tests: [{ projectName: 'desktop', status: 'skipped', annotations: [{ type: 'skip' }], results: [{ duration: 0 }] }] }] }],
    });
    expect(세기({ 'gate3-final-1.json': 글 }).cases['MKT-FN-009']).toMatchObject({ runs: 1, skipped: 1, pass: 0, last: 'skipped' });
  });
});

describe('돌려보기읽기 — 결과 폴더', () => {
  it('gate3-* 기록만 읽고 once- 기록 · 깨진 기록은 건너뛴다. 폴더가 없으면 빈 결과다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'trials-'));
    try {
      const 한판 = 기록({ 'mkt/MKT-FN-001.spec.ts': [{ status: 'expected' }] }, 아침);
      writeFileSync(join(폴더, 'gate3-final-1.json'), 한판);
      writeFileSync(join(폴더, 'once-a-1.json'), 한판);
      writeFileSync(join(폴더, 'gate3-part-a-1.json'), '{깨짐');
      expect(돌려보기읽기(폴더)).toEqual({ rounds: 1, cases: { 'MKT-FN-001': { runs: 1, pass: 1, fail: 0, blocked: 0, skipped: 0, mismatch: 0, last: 'pass' } } });
      expect(돌려보기읽기(join(폴더, '없음'))).toEqual({ rounds: 0, cases: {} });
      writeFileSync(join(폴더, 'gate3-app-빨강.jsonl'), `${JSON.stringify({ 파일: 'm/A.spec.ts', tcId: 'A', 수정: 1, 오류: null, 기록: 'gate3-app-1~P1~1.json', ms: 60_000 })}\n`);
      expect(돌려보기읽기(폴더)).toMatchObject({ rounds: 1, reruns: { kinds: { first: { runs: 1, minutes: 1 } }, finalFail: 0 } });
      expect(돌려보기읽기(폴더)).not.toHaveProperty('refailAsked');
      writeFileSync(join(폴더, 'spec-differs-refail.txt'), 'MKT-FN-001 수정한 뒤 같은 확인 문장이 또 Fail: 검증 실패: a\nMKT-FN-002 수정한 뒤 같은 확인 문장이 또 Fail: 검증 실패: b\n');
      expect(돌려보기읽기(폴더)).toMatchObject({ rounds: 1, refailAsked: 2 });
    } finally {
      rmSync(폴더, { recursive: true, force: true });
    }
  });

  it('프로시저가 케이스 판정을 못 남기고 빨갛게 끝난 판은 판정을 못 남긴 케이스마다 그 판의 판정으로 센다 — 파일 이름 하나로 세면 받아들이는 기준에서 빠진다', () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'trials-'));
    try {
      mkdirSync(join(트리, 'tests', 'g'), { recursive: true });
      mkdirSync(join(트리, 'gate3'));
      writeFileSync(join(트리, 'tests', 'g', 'XQ-TP-001.spec.ts'), 프로시저글(정상본문));
      const 첨부 = [{ tcId: 'XQ-FN-101', status: 'PASS' }];
      writeFileSync(join(트리, 'gate3', 'gate3-app-1~A1~1.json'), 기록({ 'g/XQ-TP-001.spec.ts': [{ projectName: 'android', status: 'unexpected', error: 'Error: 앱이 꺼졌다', 첨부 }] }, 아침));
      const 결과 = 돌려보기읽기(join(트리, 'gate3'), 트리);
      expect('cases' in 결과 && Object.keys(결과.cases).sort()).toEqual(['XQ-FN-101', 'XQ-FN-102', 'XQ-FN-103']);
      expect('cases' in 결과 && 결과.cases['XQ-FN-102']).toMatchObject({ runs: 1, fail: 1, last: 'broken' });
      expect('cases' in 결과 && 받아들임거부사유(결과, '', new Set(['XQ-FN-101', 'XQ-FN-102', 'XQ-FN-103']))).toMatch(/돈 케이스 3건 가운데 깨짐 2건/);
    } finally {
      rmSync(트리, { recursive: true, force: true });
    }
  });
});
