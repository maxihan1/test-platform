// 디바이스 실행 집계 검사 — 받아들임 기준(디바이스 실행 0건 · held 없이 안 돈 케이스)과 끝 검사 줄이 같은 판정으로 세는지 (작성-원장.md "디바이스에서 실행하지 못한 케이스")
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 디바이스나누기, 디바이스실행셈 } from './authoring-device-runs.js';

const 자리들: string[] = [];
afterEach(() => {
  for (const 자리 of 자리들.splice(0)) rmSync(자리, { recursive: true, force: true });
});

const 케이스글 = (tcId: string, held = '', 머리 = '') => `${머리}defineCase({\n  tcId: '${tcId}',\n  platforms: ['android'],\n${held}}, async ({ game }) => { await game.click('Start'); });`;

/** android 결과 한 벌 — 파일마다 상태 하나 */
const 결과 = (파일들: Record<string, string>, startTime: string) =>
  JSON.stringify({
    config: { workers: 1, metadata: { slowApi: false } },
    stats: { startTime },
    suites: Object.entries(파일들).map(([file, status]) => ({ file, specs: [{ tests: [{ projectName: 'android', status, results: [{ duration: 30_000 }] }] }] })),
  });

describe('디바이스나누기', () => {
  it('케이스마다 실행함 · held 없이 안 돎 · 실행 못 함 held 로 나누고, 그 밖 held 는 실행 기록이 없으면 held 를 단 채 안 돈 수로 센다', () => {
    const 보류 = new Map<string, Map<string | null, string>>([
      ['g/G-TP-001.spec.ts', new Map([['G-FN-003', '보류 — 실행 못 함(디바이스를 할당하지 못함)']])],
      ['g/G-FN-005.spec.ts', new Map([['G-FN-005', '판정 불가 — 기획서에 기준이 없다']])],
      ['g/G-FN-006.spec.ts', new Map([['G-FN-006', '보류 — 실행 못 함(앱 설치 실패)']])],
    ]);
    const 셈 = 디바이스나누기(
      '게임',
      [
        ['g/G-TP-001.spec.ts', { 상태: '빨강', 오류: '골드가 0 이다' }, [['G-FN-001', { 상태: '초록' }], ['G-FN-002', { 상태: '막힘', 막은: 'G-FN-001' }], ['G-FN-003', { 상태: '초록' }]]],
        ['g/G-FN-004.spec.ts', { 상태: '안돎' }],
        ['g/G-FN-005.spec.ts', { 상태: '안돎' }],
        ['g/G-FN-006.spec.ts', { 상태: '안돎' }],
        ['g/G-FN-007.spec.ts', { 상태: '폰차이', 빨간폰들: ['R3CR10TCVCD'], 오류: '골드가 0 이다' }],
      ],
      (f) => 보류.get(f) ?? new Map(),
    );
    expect(셈).toEqual({ 갈래: '게임', 실행: 2, 안돈: ['g/G-TP-001.spec.ts G-FN-002', 'g/G-FN-004.spec.ts'], 실행못함: ['g/G-TP-001.spec.ts G-FN-003', 'g/G-FN-006.spec.ts'], 실행못함이유: ['디바이스를 할당하지 못함', '앱 설치 실패'], 보류안돈: 1 });
  });
});

describe('디바이스실행셈 — 이번에 쓰거나 수정한 디바이스 케이스만 센다', () => {
  it('트리의 held 글과 그 종류의 디바이스 기록으로 세고, 도우미만 변경돼 닿은 기존 케이스 표본은 세지 않는다', () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'device-runs-'));
    자리들.push(트리);
    mkdirSync(join(트리, 'tests', 'g', 'helpers'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'g', 'helpers', 'login.ts'), 'export const 로그인 = 1;');
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-001.spec.ts'), 케이스글('G-FN-001'));
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-002.spec.ts'), 케이스글('G-FN-002'));
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-003.spec.ts'), 케이스글('G-FN-003', "  held: '보류 — 실행 못 함(디바이스를 할당하지 못함)',\n"));
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-009.spec.ts'), 케이스글('G-FN-009', '', "import { 로그인 } from './helpers/login.js';\n"));
    const 결과폴더 = join(트리, 'gate3');
    mkdirSync(결과폴더);
    writeFileSync(join(결과폴더, 'gate3-game-1.json'), 결과({ 'g/G-FN-001.spec.ts': 'expected' }, '2999-01-01T00:00:00.000Z'));
    const 바뀐 = ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-002.spec.ts', 'tests/g/G-FN-003.spec.ts', 'tests/g/helpers/login.ts'];

    expect(디바이스실행셈(결과폴더, 트리, 'g', 바뀐, '게임')).toEqual({ 갈래: '게임', 실행: 1, 안돈: ['g/G-FN-002.spec.ts'], 실행못함: ['g/G-FN-003.spec.ts'], 실행못함이유: ['디바이스를 할당하지 못함'], 보류안돈: 0 });
    expect(디바이스실행셈(결과폴더, 트리, 'g', 바뀐, '앱')).toEqual({ 갈래: '앱', 실행: 0, 안돈: ['g/G-FN-001.spec.ts', 'g/G-FN-002.spec.ts'], 실행못함: ['g/G-FN-003.spec.ts'], 실행못함이유: ['디바이스를 할당하지 못함'], 보류안돈: 0 });
  });
});
