// 같은 함수 Fail 셋 미루기 검사. 오류 자리(파일 · 줄)가 든 함수를 찾고, 서로 다른 프로시저 셋이 같은 함수에서 Fail 하면 그 함수를 쓰는 아직 시작 안 한 프로시저만 건너뛴다
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 단위그래프 } from './authoring-reach-fn.js';
import { 폰실행 } from './authoring-run3-game.js';
import { 같은함수세기, 자리단위 } from './authoring-same-fn.js';

let 폴더들: string[] = [];
afterEach(() => {
  for (const d of 폴더들) rmSync(d, { recursive: true, force: true });
  폴더들 = [];
  vi.restoreAllMocks();
});

const 화면 = [
  'export class 홈화면 {',
  '  constructor(private app: { 누르기(x: string): Promise<void> }) {}',
  '  async 열기() {',
  "    await this.app.누르기('열기');",
  '  }',
  '  async 닫기() {',
  "    await this.app.누르기('닫기');",
  '  }',
  '}',
  '',
].join('\n');
const 도우미 = [
  "import { 홈화면 } from '../pages/home.page.js';",
  'export async function 들어가기(app: { 누르기(x: string): Promise<void> }) {',
  '  await new 홈화면(app).열기();',
  '}',
  '',
].join('\n');
const 케이스 = (id: string, 몸: string) =>
  `import { 홈화면 } from './pages/home.page.js';\nimport { 들어가기 } from './helpers/enter.helper.js';\ndefineCase({ tcId: '${id}', platforms: ['android'] }, async ({ app }) => { ${몸} });\n`;
const 파일들 = [
  { 경로: 'g/pages/home.page.ts', 글: 화면 },
  { 경로: 'g/helpers/enter.helper.ts', 글: 도우미 },
  ...['A', 'B', 'C'].map((id) => ({ 경로: `g/${id}.spec.ts`, 글: 케이스(id, 'await new 홈화면(app).열기();') })),
  { 경로: 'g/D.spec.ts', 글: 케이스('D', 'await 들어가기(app);') },
  { 경로: 'g/E.spec.ts', 글: 케이스('E', 'await new 홈화면(app).닫기();') },
];
const 열기자리 = { 파일: 'tests/g/pages/home.page.ts', 줄: 4, 함수: '홈화면.열기' };
const 빨간판 = (...자리들: { 파일: string; 줄: number }[]) => ({
  상태들: ['unexpected'],
  케이스들: 자리들.map((자리, i) => ({ tcId: `T-${i}`, 상태: '빨강' as const, 오류: '홈 화면이 안 떴다', 재료: { 자리 } })),
});

describe('자리단위: 오류 자리가 든 함수', () => {
  it('그 줄을 품은 메서드 · 함수를 찾고, 어느 함수에도 없는 줄 · 케이스 본문 · 폴더 밖 파일은 null 이다', () => {
    const 그래프 = 단위그래프(파일들);
    expect(자리단위(그래프, 열기자리)).toBe('g/pages/home.page.ts#홈화면.열기');
    expect(자리단위(그래프, { 파일: 'tests/g/pages/home.page.ts', 줄: 7 })).toBe('g/pages/home.page.ts#홈화면.닫기');
    expect(자리단위(그래프, { 파일: 'tests/g/helpers/enter.helper.ts', 줄: 3, 함수: '들어가기' })).toBe('g/helpers/enter.helper.ts#들어가기');
    expect(자리단위(그래프, { 파일: 'tests/g/pages/home.page.ts', 줄: 1 })).toBeNull();
    expect(자리단위(그래프, { 파일: 'tests/g/A.spec.ts', 줄: 3 })).toBeNull();
    expect(자리단위(그래프, { 파일: 'tests/h/pages/home.page.ts', 줄: 4 })).toBeNull();
  });
});

describe('같은함수세기: 같은 함수에서 서로 다른 프로시저 셋이 Fail 하면', () => {
  it('그 함수를 쓰는 아직 시작 안 한 프로시저만 건너뛰고, 이미 시작한 것과 그 함수를 안 쓰는 것은 실행한다. 옛 형태 파일도 판의 자리로 센다', () => {
    const 셈 = 같은함수세기('[폰 돌려 보기]', () => 파일들);
    for (const f of ['g/A.spec.ts', 'g/B.spec.ts', 'g/C.spec.ts']) expect(셈.건너뛸까(f)).toBe(false);
    셈.적기(new Map([['g/A.spec.ts', [빨간판(열기자리)]]]));
    셈.적기(new Map([['g/B.spec.ts', [빨간판(열기자리)]]]));
    셈.적기(new Map([['g/C.spec.ts', [{ 상태들: ['unexpected'], 재료: { 자리: 열기자리 } }]]]));
    expect(셈.말()).toBeNull();
    expect(셈.건너뛸까('g/D.spec.ts')).toBe(true);
    expect(셈.건너뛸까('g/E.spec.ts')).toBe(false);
    expect(셈.건너뛸까('g/A.spec.ts')).toBe(false);
    expect(셈.건너뛸까('g/D.spec.ts')).toBe(true);
    const 말 = 셈.말();
    expect(말).toMatch(/^서로 다른 프로시저 3건이 같은 함수에서 Fail: 홈화면\.열기 \(tests\/g\/pages\/home\.page\.ts:3\) · g\/A\.spec\.ts · g\/B\.spec\.ts · g\/C\.spec\.ts\n이 함수를 쓰는 프로시저 1건은 이번에 실행하지 않았다: g\/D\.spec\.ts\n/);
    expect(말).toMatch(/이 함수부터 보고 한 곳을 수정한 뒤 같은 명령을 부르면 실행하지 않은 프로시저는 다음 차수에 실행한다/);
    expect(말).toMatch(/이 함수를 수정하지 않고 같은 명령을 부르면 이번 차수에 실행한다/);
  });

  it('한 프로시저 안의 케이스 셋 · 케이스 본문에서 난 Fail · 자리를 모르는 Fail · Pass 케이스는 세지 않는다', () => {
    const 셈 = 같은함수세기('[폰 돌려 보기]', () => 파일들);
    셈.적기(new Map([['g/A.spec.ts', [빨간판(열기자리, 열기자리, 열기자리)]]]));
    셈.적기(new Map([['g/B.spec.ts', [빨간판({ 파일: 'tests/g/B.spec.ts', 줄: 3 })]]]));
    셈.적기(new Map([['g/C.spec.ts', [{ 상태들: ['unexpected'], 케이스들: [{ tcId: 'C-1', 상태: '빨강' as const, 오류: '오류 글 없음', 재료: {} }] }]]]));
    셈.적기(new Map([['g/E.spec.ts', [{ 상태들: ['expected'], 케이스들: [{ tcId: 'E-1', 상태: '초록' as const, 오류: null, 재료: { 자리: 열기자리 } }] }]]]));
    expect(셈.건너뛸까('g/D.spec.ts')).toBe(false);
    expect(셈.말()).toBeNull();
  });

  it('케이스가 쓰는 함수를 따라가지 못하면 한 번만 알리고 건너뛰지 않는다', () => {
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const 셈 = 같은함수세기('[폰 돌려 보기]', () => {
      throw new Error('케이스 폴더를 못 읽었다\n자세히');
    });
    for (const f of ['g/A.spec.ts', 'g/B.spec.ts', 'g/C.spec.ts']) 셈.적기(new Map([[f, [빨간판(열기자리)]]]));
    expect(셈.건너뛸까('g/D.spec.ts')).toBe(false);
    expect(오류.mock.calls.map((c) => String(c[0]))).toEqual(['[폰 돌려 보기] 케이스가 쓰는 함수를 따라가지 못해 같은 함수 Fail 로 미루지 않는다: 케이스 폴더를 못 읽었다']);
  });
});

const PC게임 = () => {
  const 트리 = mkdtempSync(join(tmpdir(), 'same-fn-'));
  폴더들.push(트리);
  const 도움 = join(트리, 'tests', 'g', 'helpers');
  mkdirSync(도움, { recursive: true });
  const 도우미글 = (누를: string) =>
    `type 게임 = { click(이름: string): Promise<void> };\nexport async function 시작하기(game: 게임) {\n  await game.click('${누를}');\n}\nexport async function 끝내기(game: 게임) {\n  await game.click('끝');\n}\n`;
  writeFileSync(join(도움, 'play.helper.ts'), 도우미글('시작'));
  const 케이스글 = (id: string, 함수: string) => `import { ${함수} } from './helpers/play.helper.js';\ndefineCase({ tcId: '${id}', platforms: ['windows'] }, async ({ game }) => { await ${함수}(game); });\n`;
  const 쓰는것 = ['G-FN-001', 'G-FN-002', 'G-FN-003', 'G-FN-004', 'G-FN-005', 'G-FN-006', 'G-FN-007'];
  for (const id of 쓰는것) writeFileSync(join(트리, 'tests', 'g', `${id}.spec.ts`), 케이스글(id, '시작하기'));
  writeFileSync(join(트리, 'tests', 'g', 'G-FN-008.spec.ts'), 케이스글('G-FN-008', '끝내기'));
  const 결과폴더 = join(트리, 'gate3');
  mkdirSync(결과폴더);
  const 가짜 = join(트리, 'bin');
  mkdirSync(가짜);
  writeFileSync(
    join(가짜, 'pw.mjs'),
    `import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
const 고침 = readFileSync('tests/g/helpers/play.helper.ts', 'utf8').includes('시작 버튼');
const 화면 = { 'g/G-FN-001.spec.ts': '로비', 'g/G-FN-002.spec.ts': '상점', 'g/G-FN-003.spec.ts': '던전', 'g/G-FN-004.spec.ts': '광장', 'g/G-FN-005.spec.ts': '마을', 'g/G-FN-006.spec.ts': '성문', 'g/G-FN-007.spec.ts': '항구' };
const 빨강 = (f) => !고침 && 화면[f] !== undefined;
const 풀림 = (f) => f === process.env.SAME_FN_RELEASE;
const 오류 = (f) => 풀림(f) ? { message: 'https://vision.test 이 HTTP 409 로 답했습니다: 잡은 기기가 아닙니다' } : { message: 화면[f] + ' 화면이 안 떴다', stack: 'Error: ' + 화면[f] + ' 화면이 안 떴다\\n    at 시작하기 (' + process.cwd() + '/tests/g/helpers/play.helper.ts:3:14)' };
appendFileSync(process.env.AUTHORING_GATE3_DIR + '/runs.txt', 파일들.join(',') + '\\n');
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: [{ projectName: 'windows', status: 빨강(file) || 풀림(file) ? 'unexpected' : 'expected', results: [{ duration: 1000, ...(빨강(file) || 풀림(file) ? { error: 오류(file) } : {}) }] }] }] })) }));
`,
  );
  writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
  mkdirSync(join(트리, '.control-cli'));
  writeFileSync(join(트리, '.control-cli', 'held'), 'pc-pc1\n');
  const 기준 = join(트리, 'base.z');
  writeFileSync(기준, '');
  const env = {
    PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준, AUTHORING_GAME_DIR: 트리, AUTHORING_GAME_PLATFORM: 'windows',
    PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/zip/g.zip', PLATFORM_BASE_URL: 'http://qa.g.test', PLATFORM_PC_GAME: 'BossRoom',
  };
  const 돈것 = () => readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n');
  return { 트리, env, 돈것, 쓰는것: 쓰는것.map((id) => `g/${id}.spec.ts`), 도우미고치기: () => writeFileSync(join(도움, 'play.helper.ts'), 도우미글('시작 버튼')) };
};
const 팜 = (상태: string) => vi.fn(async () => new Response(JSON.stringify({ value: { devices: [{ serial: 'pc-pc1', state: 상태, platform: 'windows' }] } }), { status: 200 })) as unknown as typeof fetch;

describe('폰실행: 게임 1차에서 같은 함수로 서로 다른 프로시저 셋이 Fail 하면', () => {
  it('그 함수를 쓰는 남은 프로시저는 실행하지 않고 1 로 끝나고, 수정하지 않고 부르면 같은 차수에서 다시 미루지 않고 다 실행하며, 함수를 수정하고 부르면 다음 차수에서 실행한다', async () => {
    const { 트리, env, 돈것, 쓰는것, 도우미고치기 } = PC게임();
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const 찍힌것 = () => 말.mock.calls.map((c) => String(c[0])).join('\n');

    expect(await 폰실행('게임', 'g', 트리, env, 팜('OCCUPIED'))).toBe(1);
    const 처음 = 돈것();
    const 미룬 = 쓰는것.filter((f) => !처음.includes(f));
    expect(미룬).toHaveLength(4);
    expect(처음).toContain('g/G-FN-008.spec.ts');
    expect(찍힌것()).toMatch(/서로 다른 프로시저 3건이 같은 함수에서 Fail: 시작하기 \(tests\/g\/helpers\/play\.helper\.ts:2\)/);
    const 줄 = 찍힌것().split('\n').find((l) => l.startsWith('이 함수를 쓰는 프로시저'));
    expect(줄).toMatch(/^이 함수를 쓰는 프로시저 4건은 이번에 실행하지 않았다: /);
    for (const f of 미룬) expect(줄).toContain(f);
    expect(찍힌것()).not.toMatch(/결과를 못 낸 묶음|서로 다른 케이스 \d+건이 같은 첫 오류로 Fail/);

    말.mockClear();
    expect(await 폰실행('게임', 'g', 트리, env, 팜('OCCUPIED'))).toBe(1);
    expect(돈것().slice(처음.length).sort()).toEqual(미룬);
    expect(찍힌것()).not.toMatch(/2\/3차 시작|같은 함수에서 Fail/);

    도우미고치기();
    말.mockClear();
    const 앞 = 돈것().length;
    expect(await 폰실행('게임', 'g', 트리, env, 팜('OCCUPIED'))).toBe(0);
    expect(찍힌것()).toMatch(/2\/3차 시작/);
    expect(돈것().slice(앞)).toEqual(expect.arrayContaining(미룬));
  });

  it('미룬 직후 그 함수를 수정하고 부르면 2차를 열어 미룬 프로시저를 실행한다', async () => {
    const { 트리, env, 돈것, 쓰는것, 도우미고치기 } = PC게임();
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await 폰실행('게임', 'g', 트리, env, 팜('OCCUPIED'))).toBe(1);
    const 처음 = 돈것();
    const 미룬 = 쓰는것.filter((f) => !처음.includes(f));
    expect(미룬).toHaveLength(4);

    도우미고치기();
    말.mockClear();
    expect(await 폰실행('게임', 'g', 트리, env, 팜('OCCUPIED'))).toBe(0);
    const 찍힌것 = 말.mock.calls.map((c) => String(c[0])).join('\n');
    expect(찍힌것).toMatch(/2\/3차 시작/);
    expect(찍힌것).not.toMatch(/같은 함수에서 Fail/);
    expect(돈것().slice(처음.length)).toEqual(expect.arrayContaining(미룬));
  });

  it('도중에 PC 할당이 풀려 2 로 끝나도 미룬 프로시저와 그 함수를 찍는다', async () => {
    const { 트리, env } = PC게임();
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await 폰실행('게임', 'g', 트리, { ...env, SAME_FN_RELEASE: 'g/G-FN-008.spec.ts' }, 팜('IDLE'))).toBe(2);
    expect(오류.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/잡기가 풀린 PC pc-pc1/);
    expect(말.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/서로 다른 프로시저 3건이 같은 함수에서 Fail: 시작하기[\s\S]*\n이 함수를 쓰는 프로시저 4건은 이번에 실행하지 않았다: /);
  });
});
