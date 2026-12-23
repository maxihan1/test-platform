// 돌려 보기 폰 부분 검사 — 잡은 폰 읽기 · 돌릴 게임 · 앱 케이스 고르기 · 끝 검사 줄 · 폰 없이 끝나는 길 (도메인/게임 §3.10 「작성 — 한 바퀴」 6 · 도메인/작성 §3.6 「앱 화면」)
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 기준목록이름 } from './authoring-base-list.js';
import { 기준글이름 } from './authoring-base-text.js';
import { 기록남기며비우기, 끝검사줄들 } from './authoring-gate3.js';
import { 빨강줄읽기 } from './authoring-proc-rerun.js';
import { 앱줄주소, 앱케이스말, 잡은폰, 폰끝검사, 폰실행, 폰판정들 } from './authoring-run3-game.js';

const 게임케이스 = `defineCase({ tcId: 'G-FN-001', platforms: ['android'] }, async ({ game }) => { await game.click('Start'); });`;
const 웹케이스 = `defineCase({ tcId: 'G-FN-002', platforms: ['desktop'] }, async ({ page }) => { await page.goto('/'); });`;

/** android 결과 한 벌 — 파일마다 상태 하나 */
const 결과 = (파일들: Record<string, string>, startTime: string) =>
  JSON.stringify({
    config: { workers: 1, metadata: { slowApi: false } },
    stats: { startTime },
    suites: Object.entries(파일들).map(([file, status]) => ({
      file,
      specs: [{ tests: [{ projectName: 'android', status, results: [{ duration: 30_000, ...(status === 'unexpected' ? { error: { message: '골드가 0 이다\n자세히' } } : {}) }] }] }],
    })),
  });

const 판 = (시작: number, 상태: string) => ({ 기록: 'gate3-game-1.json', 시작, 느림: false, 끝: false, 상태들: [상태], 시간들: [30_000], 오류: 상태 === 'unexpected' ? '골드가 0 이다' : null });

/** 로그인 도우미. 테스트마다 로그아웃이 누르는 글자만 변경한다 */
const 로그인도우미 = (로그아웃: string) =>
  `type 게임 = { click(이름: string): Promise<void> };\nexport async function 로그인(game: 게임) { await game.click('로그인'); }\nexport async function 로그아웃(game: 게임) { await game.click('${로그아웃}'); }\n`;
const 함수케이스 = (id: string, 함수: string) => `import { ${함수} } from './helpers/login.js';\n${게임케이스.replace('G-FN-001', id).replace("game.click('Start')", `${함수}(game)`)}`;

/** 에이전트가 자료 폴더에 두는 기준 목록과 기준 글. 경로는 저장소 기준이다 */
function 기준두기(트리: string, 글들: Record<string, string>): string {
  const 자료 = join(트리, '자료');
  mkdirSync(자료);
  writeFileSync(join(자료, 기준목록이름), Object.keys(글들).map((p) => `100644 blob 0\t${p}`).join('\0'));
  writeFileSync(join(자료, 기준글이름), JSON.stringify(글들));
  return join(자료, 기준목록이름);
}

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

function 트리만들기(): { 트리: string; 결과폴더: string } {
  const 트리 = mkdtempSync(join(tmpdir(), 'run3-game-'));
  자리들.push(트리);
  mkdirSync(join(트리, 'tests', 'g'), { recursive: true });
  writeFileSync(join(트리, 'tests', 'g', 'G-FN-001.spec.ts'), 게임케이스);
  writeFileSync(join(트리, 'tests', 'g', 'G-FN-002.spec.ts'), 웹케이스);
  const 결과폴더 = join(트리, 'gate3');
  mkdirSync(결과폴더);
  return { 트리, 결과폴더 };
}

describe('폰판정들 — 고친 뒤 폰에서 돈 기록으로 판정한다', () => {
  it('고친 뒤 기록이 없으면 안돎, 같은 폰 · 계정으로 다시 돌아 초록이면 초록, 고치기 전 기록은 안 본다', () => {
    const 기록 = new Map([['g/A.spec.ts', [판(100, 'unexpected')]], ['g/B.spec.ts', [판(50, 'expected')]], ['g/D.spec.ts', [판(100, 'unexpected'), 판(200, 'expected')]]]);
    expect(폰판정들({ 'g/A.spec.ts': 90, 'g/B.spec.ts': 90, 'g/C.spec.ts': 90, 'g/D.spec.ts': 90 }, 기록).map(([f, p]) => [f, p.상태])).toEqual([
      ['g/A.spec.ts', '빨강'],
      ['g/B.spec.ts', '안돎'],
      ['g/C.spec.ts', '안돎'],
      ['g/D.spec.ts', '초록'],
    ]);
  });
});

describe('폰판정들 — PC 게임은 선언한 윈도우 값이 다 돌아야 판정한다', () => {
  it('PS5 만 돌고 Xbox 가 시간 안에 못 돌았으면 초록이 아니라 안돎이고, 둘 다 돌았으면 초록이다', () => {
    const 패드판 = (자리: string) => ({ ...판(2000, 'expected'), 기록: `gate3-game-1~${자리}~1.json` });
    const 값들 = () => ['windows-ps5', 'windows-xbox'];
    expect(폰판정들({ 'g/A.spec.ts': 1000 }, new Map([['g/A.spec.ts', [패드판('pc-pc1:ps5')]]]), [], [1], 값들)).toEqual([['g/A.spec.ts', { 상태: '안돎' }]]);
    expect(폰판정들({ 'g/A.spec.ts': 1000 }, new Map([['g/A.spec.ts', [패드판('pc-pc1:ps5'), 패드판('pc-pc1:xbox')]]]), [], [1], 값들)).toEqual([['g/A.spec.ts', { 상태: '초록' }]]);
    expect(폰판정들({ 'g/B.spec.ts': 1000 }, new Map([['g/B.spec.ts', [패드판('pc-pc1')]]]), [], [1], () => ['windows'])).toEqual([['g/B.spec.ts', { 상태: '초록' }]]);
  });
});

describe('잡은폰 — AI 가 잡은 폰 번호(게임 .control-cli/held · 앱 .appium-cli/held)', () => {
  it('폰 번호 형태면 읽고, 없거나 형태가 아니거나 링크면 null', () => {
    const { 트리 } = 트리만들기();
    expect(잡은폰(트리)).toBeNull();
    mkdirSync(join(트리, '.control-cli'));
    writeFileSync(join(트리, '.control-cli', 'held'), 'R5CT1234ABC\n');
    expect(잡은폰(트리)).toBe('R5CT1234ABC');
    writeFileSync(join(트리, '.control-cli', 'held'), 'a b; rm -rf');
    expect(잡은폰(트리)).toBeNull();
    rmSync(join(트리, '.control-cli', 'held'));
    writeFileSync(join(트리, 'elsewhere'), 'R5CT1234ABC');
    symlinkSync(join(트리, 'elsewhere'), join(트리, '.control-cli', 'held'));
    expect(잡은폰(트리)).toBeNull();
    expect(잡은폰(트리, '앱')).toBeNull();
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    expect(잡은폰(트리, '앱')).toBe('R3CR10TCVCD');
  });

  it('기록 시각이 30분을 넘었으면 VISION 이 이미 푼 할당이다 — null 이고 기록을 삭제해 늘리기 · release 가 남의 할당을 건드리지 않는다', () => {
    const { 트리 } = 트리만들기();
    mkdirSync(join(트리, '.control-cli'));
    writeFileSync(join(트리, '.control-cli', 'held'), 'R5CT1234ABC');
    const 옛날 = new Date(Date.now() - 31 * 60_000);
    utimesSync(join(트리, '.control-cli', 'held'), 옛날, 옛날);
    expect(잡은폰(트리)).toBeNull();
    expect(existsSync(join(트리, '.control-cli', 'held'))).toBe(false);
  });
});

describe('폰끝검사 · 끝검사줄들 — 게임 · 앱 케이스는 웹 경고 대신 폰 돌려 보기 줄', () => {
  it('이번 작성이 닿은 폰 케이스 가운데 안 돈 것을 종류 이름으로 알리고, 끝검사줄들은 폰 케이스를 안 본다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'])).toEqual(['**⚠️ 폰에서 돌려 보지 않은 게임 케이스 1개 / 이번에 닿은 1개** — 정식 실행에서 처음 돈다 · g/G-FN-001.spec.ts']);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'], '앱')).toEqual(['**⚠️ 폰에서 돌려 보지 않은 앱 케이스 1개 / 이번에 닿은 1개** — 정식 실행에서 처음 돈다 · g/G-FN-001.spec.ts']);
    expect(끝검사줄들(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts']).join('\n')).not.toMatch(/앱 케이스|게임 케이스/);
  });

  it('안 돈 케이스가 많으면 수를 굵게 맨 앞에 · 이번에 닿은 수와 같이 싣고 파일 이름은 10개까지만 적는다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 바뀐 = Array.from({ length: 12 }, (_, i) => `tests/g/G-FN-${String(i + 101)}.spec.ts`);
    for (const f of 바뀐) writeFileSync(join(트리, f), 게임케이스.replace('G-FN-001', f.slice(8, 16)));
    writeFileSync(join(결과폴더, 'gate3-game-1.json'), 결과({ 'g/G-FN-101.spec.ts': 'unexpected' }, '2999-01-01T00:00:00.000Z'));
    const 줄들 = 폰끝검사(결과폴더, 트리, 'g', 바뀐);
    expect(줄들[0]).toBe(
      `**⚠️ 폰에서 돌려 보지 않은 게임 케이스 11개 / 이번에 닿은 12개** — 정식 실행에서 처음 돈다 · ${바뀐.slice(1, 11).map((f) => f.slice(6)).join(' · ')} · 외 1개`,
    );
    expect(줄들[1]).toBe('⚠️ 폰에서 Fail 한 게임 케이스 1개 — g/G-FN-101.spec.ts');
  });

  it('고친 뒤 Fail 한 케이스를 알리고, Pass 면 줄이 없다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    writeFileSync(join(결과폴더, 'gate3-game-1.json'), 결과({ 'g/G-FN-001.spec.ts': 'unexpected' }, '2999-01-01T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'])).toEqual(['⚠️ 폰에서 Fail 한 게임 케이스 1개 — g/G-FN-001.spec.ts']);
    writeFileSync(join(결과폴더, 'gate3-game-2.json'), 결과({ 'g/G-FN-001.spec.ts': 'expected' }, '2999-01-02T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'])).toEqual([]);
  });

  it('앱 종류는 gate3-app 기록만 본다 — 게임 기록이 초록이어도 앱은 안 돈 것이다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    writeFileSync(join(결과폴더, 'gate3-game-1.json'), 결과({ 'g/G-FN-001.spec.ts': 'expected' }, '2999-01-01T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'], '앱')).toEqual(['**⚠️ 폰에서 돌려 보지 않은 앱 케이스 1개 / 이번에 닿은 1개** — 정식 실행에서 처음 돈다 · g/G-FN-001.spec.ts']);
    writeFileSync(join(결과폴더, 'gate3-app-1.json'), 결과({ 'g/G-FN-001.spec.ts': 'unexpected' }, '2999-01-01T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'], '앱')).toEqual(['⚠️ 폰에서 Fail 한 앱 케이스 1개 — g/G-FN-001.spec.ts']);
  });

  it('도우미만 바뀌었으면 그 도우미를 쓰는 기존 케이스는 표본 1개만 보고, 뺀 수를 따로 알린다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    mkdirSync(join(트리, 'tests', 'g', 'helpers'));
    writeFileSync(join(트리, 'tests', 'g', 'helpers', 'login.ts'), 'export const 로그인 = 1;');
    const 도우미케이스 = (id: string) => `import { 로그인 } from './helpers/login.js';\n${게임케이스.replace('G-FN-001', id)}`;
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-001.spec.ts'), 도우미케이스('G-FN-001'));
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-003.spec.ts'), 도우미케이스('G-FN-003'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/helpers/login.ts'], '앱')).toEqual([
      '**⚠️ 폰에서 돌려 보지 않은 앱 케이스 1개 / 이번에 닿은 2개** — 정식 실행에서 처음 돈다 · g/G-FN-001.spec.ts',
      '⚠️ 도우미가 바뀌었는데 폰에서 안 돈 기존 앱 케이스 1개 — 「바뀐 파일 · 케이스가 바로 쓰는 화면」 짝마다 표본 1개만 돈다(돌릴 것 1개). 정식 실행에서 처음 돈다',
    ]);
  });

  it('한 번 초록이던 케이스는 도우미를 고쳐도 다시 안 본다 — 빨갛던 케이스와 케이스 파일을 고친 것만 다시 본다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 자리 = (이름: string) => join(트리, 'tests', 'g', 이름);
    mkdirSync(자리('helpers'));
    const 도우미케이스 = (id: string) => `import { 로그인 } from './helpers/login.js';\n${게임케이스.replace('G-FN-001', id)}`;
    for (const id of ['G-FN-001', 'G-FN-003', 'G-FN-004']) writeFileSync(자리(`${id}.spec.ts`), 도우미케이스(id));
    writeFileSync(자리('helpers/login.ts'), 'export const 로그인 = 1;');
    const 쓴때 = new Date('2030-01-01T00:00:00.000Z');
    const 고친때 = new Date('2030-01-03T00:00:00.000Z');
    for (const 이름 of ['G-FN-001.spec.ts', 'G-FN-003.spec.ts', 'G-FN-004.spec.ts', 'helpers/login.ts']) utimesSync(자리(이름), 쓴때, 쓴때);
    const 바뀐 = ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-003.spec.ts', 'tests/g/G-FN-004.spec.ts', 'tests/g/helpers/login.ts'];
    writeFileSync(join(결과폴더, 'gate3-game-1.json'), 결과({ 'g/G-FN-001.spec.ts': 'expected', 'g/G-FN-003.spec.ts': 'unexpected', 'g/G-FN-004.spec.ts': 'expected' }, '2030-01-02T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐)).toEqual(['⚠️ 폰에서 Fail 한 게임 케이스 1개 — g/G-FN-003.spec.ts']);
    // 도우미를 고친다 — Pass 였던 001 · 004 는 그대로, Fail 했던 003 만 다시 돌 것이 된다
    writeFileSync(자리('helpers/login.ts'), 'export const 로그인 = 2;');
    utimesSync(자리('helpers/login.ts'), 고친때, 고친때);
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐)).toEqual([
      '**⚠️ 폰에서 돌려 보지 않은 게임 케이스 1개 / 이번에 닿은 3개** — 정식 실행에서 처음 돈다 · g/G-FN-003.spec.ts',
      '⚠️ 도우미 · 화면 파일을 고친 뒤 폰에서 다시 안 돈 Pass 게임 케이스 2개 — 한 번 Pass 면 다시 돌리지 않는다. 정식 실행에서 다시 돈다',
    ]);
    // 케이스 파일 자체를 고치면 Pass 였어도 다시 돈다
    writeFileSync(자리('G-FN-004.spec.ts'), `${도우미케이스('G-FN-004')}\n`);
    utimesSync(자리('G-FN-004.spec.ts'), 고친때, 고친때);
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐)).toEqual([
      '**⚠️ 폰에서 돌려 보지 않은 게임 케이스 2개 / 이번에 닿은 3개** — 정식 실행에서 처음 돈다 · g/G-FN-003.spec.ts · g/G-FN-004.spec.ts',
      '⚠️ 도우미 · 화면 파일을 고친 뒤 폰에서 다시 안 돈 Pass 게임 케이스 1개 — 한 번 Pass 면 다시 돌리지 않는다. 정식 실행에서 다시 돈다',
    ]);
  });

  it('앱 종류는 도우미를 고치면 그 도우미를 쓰는 초록 케이스도 다음 회차에 다시 본다 (2026-12-06 사용자)', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 자리 = (이름: string) => join(트리, 'tests', 'g', 이름);
    mkdirSync(자리('helpers'));
    const 도우미케이스 = (id: string) => `import { 로그인 } from './helpers/login.js';\n${게임케이스.replace('G-FN-001', id).replace("game.click('Start')", 'game.click(String(로그인))')}`;
    for (const id of ['G-FN-001', 'G-FN-003']) writeFileSync(자리(`${id}.spec.ts`), 도우미케이스(id));
    writeFileSync(자리('helpers/login.ts'), 'export const 로그인 = 1;');
    const 쓴때 = new Date('2030-01-01T00:00:00.000Z');
    const 고친때 = new Date('2030-01-03T00:00:00.000Z');
    for (const 이름 of ['G-FN-001.spec.ts', 'G-FN-003.spec.ts', 'helpers/login.ts']) utimesSync(자리(이름), 쓴때, 쓴때);
    const 바뀐 = ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-003.spec.ts', 'tests/g/helpers/login.ts'];
    writeFileSync(join(결과폴더, 'gate3-app-1.json'), 결과({ 'g/G-FN-001.spec.ts': 'expected', 'g/G-FN-003.spec.ts': 'unexpected' }, '2030-01-02T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐, '앱')).toEqual(['⚠️ 폰에서 Fail 한 앱 케이스 1개 — g/G-FN-003.spec.ts']);
    writeFileSync(자리('helpers/login.ts'), 'export const 로그인 = 2;');
    utimesSync(자리('helpers/login.ts'), 고친때, 고친때);
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐, '앱')).toEqual(['**⚠️ 폰에서 돌려 보지 않은 앱 케이스 2개 / 이번에 닿은 2개** — 정식 실행에서 처음 돈다 · g/G-FN-001.spec.ts · g/G-FN-003.spec.ts']);
  });

  it('앱은 도우미의 주석만 수정하면 다시 보지 않고, 함수를 수정하면 그 함수를 쓰는 케이스만 다시 본다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 자리 = (이름: string) => join(트리, 'tests', 'g', 이름);
    mkdirSync(자리('helpers'));
    for (const [id, 함수] of [['G-FN-001', '로그인'], ['G-FN-003', '로그아웃']] as const) writeFileSync(자리(`${id}.spec.ts`), 함수케이스(id, 함수));
    writeFileSync(자리('helpers/login.ts'), 로그인도우미('로그아웃'));
    const 쓴때 = new Date('2030-01-01T00:00:00.000Z');
    const 고친때 = new Date('2030-01-03T00:00:00.000Z');
    for (const 이름 of ['G-FN-001.spec.ts', 'G-FN-003.spec.ts', 'helpers/login.ts']) utimesSync(자리(이름), 쓴때, 쓴때);
    const 바뀐 = ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-003.spec.ts', 'tests/g/helpers/login.ts'];
    writeFileSync(join(결과폴더, 'gate3-app-1.json'), 결과({ 'g/G-FN-001.spec.ts': 'expected', 'g/G-FN-003.spec.ts': 'expected' }, '2030-01-02T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐, '앱')).toEqual([]);
    writeFileSync(자리('helpers/login.ts'), `// 로그인 · 로그아웃 단추를 누른다\n${로그인도우미('로그아웃')}`);
    utimesSync(자리('helpers/login.ts'), 고친때, 고친때);
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐, '앱')).toEqual([]);
    writeFileSync(자리('helpers/login.ts'), 로그인도우미('나가기'));
    utimesSync(자리('helpers/login.ts'), 고친때, 고친때);
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐, '앱')).toEqual(['**⚠️ 폰에서 돌려 보지 않은 앱 케이스 1개 / 이번에 닿은 2개** — 정식 실행에서 처음 돈다 · g/G-FN-003.spec.ts']);
  });

  it('앱에서 앞서 Fail 이던 케이스는 지금처럼 쓰는 파일이 바뀌면 다시 보고, Pass 이던 케이스는 쓰는 함수가 그대로면 다시 보지 않는다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 자리 = (이름: string) => join(트리, 'tests', 'g', 이름);
    mkdirSync(자리('helpers'));
    for (const [id, 함수] of [['G-FN-001', '로그인'], ['G-FN-003', '로그아웃']] as const) writeFileSync(자리(`${id}.spec.ts`), 함수케이스(id, 함수));
    writeFileSync(자리('helpers/login.ts'), 로그인도우미('로그아웃'));
    const 쓴때 = new Date('2030-01-01T00:00:00.000Z');
    const 고친때 = new Date('2030-01-03T00:00:00.000Z');
    for (const 이름 of ['G-FN-001.spec.ts', 'G-FN-003.spec.ts', 'helpers/login.ts']) utimesSync(자리(이름), 쓴때, 쓴때);
    const 바뀐 = ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-003.spec.ts', 'tests/g/helpers/login.ts'];
    writeFileSync(join(결과폴더, 'gate3-app-1.json'), 결과({ 'g/G-FN-001.spec.ts': 'expected', 'g/G-FN-003.spec.ts': 'unexpected' }, '2030-01-02T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐, '앱')).toEqual(['⚠️ 폰에서 Fail 한 앱 케이스 1개 — g/G-FN-003.spec.ts']);
    writeFileSync(자리('helpers/login.ts'), `${로그인도우미('로그아웃')}export const 기다림 = 3_000;\n`);
    utimesSync(자리('helpers/login.ts'), 고친때, 고친때);
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐, '앱')).toEqual(['**⚠️ 폰에서 돌려 보지 않은 앱 케이스 1개 / 이번에 닿은 2개** — 정식 실행에서 처음 돈다 · g/G-FN-003.spec.ts']);
  });

  it('기준 글이 있으면 기존 케이스 표본은 기준과 달라진 함수를 쓰는 케이스에서만 선택하고, 그 함수를 안 쓰는 기존 케이스는 표본 수에도 안 센다', () => {
    for (const 종류 of ['앱', '게임'] as const) {
      const { 트리, 결과폴더 } = 트리만들기();
      const 자리 = (이름: string) => join(트리, 'tests', 'g', 이름);
      mkdirSync(자리('helpers'));
      for (const [id, 함수] of [['G-FN-001', '로그인'], ['G-FN-003', '로그아웃'], ['G-FN-004', '로그인']] as const) writeFileSync(자리(`${id}.spec.ts`), 함수케이스(id, 함수));
      writeFileSync(자리('helpers/login.ts'), 로그인도우미('나가기'));
      const 기준목록 = 기준두기(트리, { 'tests/g/helpers/login.ts': 로그인도우미('로그아웃') });
      expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/helpers/login.ts'], 종류, false, 기준목록)).toEqual([
        `**⚠️ 폰에서 돌려 보지 않은 ${종류} 케이스 1개 / 이번에 닿은 1개** — 정식 실행에서 처음 돈다 · g/G-FN-003.spec.ts`,
      ]);
    }
  });

  it('held 줄만 단 케이스는 다시 돌릴 것이 아니고 빨강으로도 안 센다 — kit 이 건너뛰니 작성 판정은 Pass 다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 자리 = join(트리, 'tests', 'g', 'G-FN-003.spec.ts');
    const 케이스글 = (held: string) => `defineCase({\n  tcId: 'G-FN-003',\n  platforms: ['android'],\n${held}}, async ({ game }) => { await game.click('Start'); });`;
    writeFileSync(자리, 케이스글(''));
    utimesSync(자리, new Date('2030-01-01T00:00:00.000Z'), new Date('2030-01-01T00:00:00.000Z'));
    writeFileSync(join(결과폴더, 'gate3-app-1.json'), 결과({ 'g/G-FN-003.spec.ts': 'unexpected' }, '2030-01-02T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-003.spec.ts'], '앱')).toEqual(['⚠️ 폰에서 Fail 한 앱 케이스 1개 — g/G-FN-003.spec.ts']);
    writeFileSync(자리, 케이스글("  held: '보류 — 3번 수정해도 Fail(골드가 0 이다)',\n"));
    utimesSync(자리, new Date('2030-01-03T00:00:00.000Z'), new Date('2030-01-03T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-003.spec.ts'], '앱')).toEqual([]);
  });

  it('실행하지 못해 held 를 단 케이스는 안 돈 줄 대신 따로 알린다 (계획 3번)', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-003.spec.ts'), `defineCase({\n  tcId: 'G-FN-003',\n  platforms: ['android'],\n  held: '보류 — 실행 못 함(디바이스를 할당하지 못함)',\n}, async ({ game }) => { await game.click('Start'); });`);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-003.spec.ts'])).toEqual([
      '**⚠️ 폰에서 돌려 보지 않은 게임 케이스 1개 / 이번에 닿은 2개** — 정식 실행에서 처음 돈다 · g/G-FN-001.spec.ts',
      '⚠️ 디바이스에서 실행하지 못해 held 를 단 게임 케이스 1건. 반영을 막으니 사람이 케이스마다 [다음에 작성] · [제외]를 선택한다 · g/G-FN-003.spec.ts',
    ]);
  });

  it('내용이 그대로면 수정 시각만 올라도(sed -i · touch) 초록이던 케이스를 다시 안 보고, 내용을 바꾸면 다시 본다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 자리 = join(트리, 'tests', 'g', 'G-FN-001.spec.ts');
    const 쓴때 = new Date('2030-01-01T00:00:00.000Z');
    const 고친때 = new Date('2030-01-03T00:00:00.000Z');
    utimesSync(자리, 쓴때, 쓴때);
    writeFileSync(join(결과폴더, 'gate3-game-1.json'), 결과({ 'g/G-FN-001.spec.ts': 'expected' }, '2030-01-02T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'])).toEqual([]);
    writeFileSync(자리, 게임케이스);
    utimesSync(자리, 고친때, 고친때);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'])).toEqual([]);
    writeFileSync(자리, 게임케이스.replace('Start', 'Play'));
    utimesSync(자리, 고친때, 고친때);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'])).toEqual(['**⚠️ 폰에서 돌려 보지 않은 게임 케이스 1개 / 이번에 닿은 1개** — 정식 실행에서 처음 돈다 · g/G-FN-001.spec.ts']);
  });

  it('케이스 파일을 이전 내용으로 복원하면 그 내용일 때 실행한 기록으로 판정하고, 다른 내용일 때 Fail 은 안 본다 (작성 하네스 개선 8번)', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 자리 = join(트리, 'tests', 'g', 'G-FN-001.spec.ts');
    const 날 = (일: string) => new Date(`2030-01-${일}T00:00:00.000Z`);
    utimesSync(자리, 날('01'), 날('01'));
    writeFileSync(join(결과폴더, 'gate3-game-1.json'), 결과({ 'g/G-FN-001.spec.ts': 'expected' }, '2030-01-02T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'])).toEqual([]);
    writeFileSync(자리, 게임케이스.replace('Start', 'Play'));
    utimesSync(자리, 날('03'), 날('03'));
    writeFileSync(join(결과폴더, 'gate3-game-2.json'), 결과({ 'g/G-FN-001.spec.ts': 'unexpected' }, '2030-01-04T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'])).toEqual(['⚠️ 폰에서 Fail 한 게임 케이스 1개 — g/G-FN-001.spec.ts']);
    writeFileSync(자리, 게임케이스);
    utimesSync(자리, 날('05'), 날('05'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'])).toEqual([]);
  });

  it('폰마다 결과가 다르던 케이스와 기존 케이스 표본은 초록이었어도 도우미를 고치면 다시 본다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 자리 = (이름: string) => join(트리, 'tests', 'g', 이름);
    mkdirSync(자리('helpers'));
    writeFileSync(자리('G-FN-001.spec.ts'), `import { 로그인 } from './helpers/login.js';\n${게임케이스}`);
    writeFileSync(자리('helpers/login.ts'), 'export const 로그인 = 1;');
    const 쓴때 = new Date('2030-01-01T00:00:00.000Z');
    const 고친때 = new Date('2030-01-03T00:00:00.000Z');
    for (const 이름 of ['G-FN-001.spec.ts', 'helpers/login.ts']) utimesSync(자리(이름), 쓴때, 쓴때);
    // 기존 케이스(도우미만 바뀜)가 표본으로 Pass 였다 — 도우미를 또 고치면 표본은 다시 돈다
    writeFileSync(join(결과폴더, 'gate3-game-1~PHONEA~1.json'), 결과({ 'g/G-FN-001.spec.ts': 'expected' }, '2030-01-02T00:00:00.000Z'));
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/helpers/login.ts'])).toEqual([]);
    writeFileSync(자리('helpers/login.ts'), 'export const 로그인 = 2;');
    utimesSync(자리('helpers/login.ts'), 고친때, 고친때);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/helpers/login.ts'])).toEqual(['**⚠️ 폰에서 돌려 보지 않은 게임 케이스 1개 / 이번에 닿은 1개** — 정식 실행에서 처음 돈다 · g/G-FN-001.spec.ts']);
    // 이번 케이스여도 다른 폰에서 Fail 했으면(폰 차이) Pass 로 지키지 않는다
    writeFileSync(자리('helpers/login.ts'), 'export const 로그인 = 1;');
    utimesSync(자리('helpers/login.ts'), 쓴때, 쓴때);
    writeFileSync(join(결과폴더, 'gate3-game-2~PHONEB~1.json'), 결과({ 'g/G-FN-001.spec.ts': 'unexpected' }, '2030-01-02T01:00:00.000Z'));
    const 바뀐 = ['tests/g/G-FN-001.spec.ts', 'tests/g/helpers/login.ts'];
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐)).toEqual(['⚠️ 폰마다 결과가 다른 게임 케이스 1개 — g/G-FN-001.spec.ts(PHONEB 에서만 Fail)']);
    writeFileSync(자리('helpers/login.ts'), 'export const 로그인 = 2;');
    utimesSync(자리('helpers/login.ts'), 고친때, 고친때);
    expect(폰끝검사(결과폴더, 트리, 'g', 바뀐)).toEqual(['**⚠️ 폰에서 돌려 보지 않은 게임 케이스 1개 / 이번에 닿은 1개** — 정식 실행에서 처음 돈다 · g/G-FN-001.spec.ts']);
  });

  it('이번에 안 닿은 게임 케이스는 안 본다', () => {
    const { 트리, 결과폴더 } = 트리만들기();
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-002.spec.ts'])).toEqual([]);
  });
});

describe('폰실행 — 폰에서 돌릴 수 없으면 Playwright 를 띄우기 전에 끝난다', () => {
  const 기준목록 = (트리: string) => {
    const 파일 = join(트리, 'base.z');
    writeFileSync(파일, '');
    return 파일;
  };

  it('게임 작성이 아니면 게임 종류 · 게임 작성이면 앱 종류가 2 — 서로의 종류를 가리킨다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await 폰실행('게임', 'g', 트리, { AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리) })).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/`앱 g` 로 돌린다/);
    expect(await 폰실행('앱', 'g', 트리, { AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리), AUTHORING_GAME_DIR: 트리 })).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/`게임 g` 로 돌린다/);
  });

  it('디바이스 팜이 안 붙었거나 잡은 폰이 없으면 이유를 찍고 2', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const env = { AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리), AUTHORING_GAME_DIR: 트리 };
    expect(await 폰실행('게임', 'g', 트리, env)).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/디바이스 팜이 안 붙어/);
    expect(await 폰실행('게임', 'g', 트리, { ...env, PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test' })).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/잡은 폰이 없다 — `npx tsx scripts\/authoring-game-hold.ts` 으로/);
    const { AUTHORING_GAME_DIR: _, ...앱env } = env;
    expect(await 폰실행('앱', 'g', 트리, { ...앱env, PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test' })).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/잡은 폰이 없다 — `npx appium-cli hold/);
  });

  it('어드민 키도 계정도 없어 앱 줄을 모르면 앱은 주소를 고르게 하지 않고 2. 게임은 서버가 없는 것이라 주소 없이 이어 간다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const env = { AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리), PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk' };
    expect(await 폰실행('앱', 'g', 트리, env)).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/앱 줄을 모른다/);
    // 막으면 작성 AI 가 디바이스에서 한 번도 안 돌리고 수정을 낸다(2026-12-23 CGQ-5 · Cats Go!)
    expect(await 폰실행('게임', 'g', 트리, { ...env, AUTHORING_GAME_DIR: 트리 })).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/잡은 폰이 없다/);
  });

  it('에이전트가 갈아 끼운 링크 파일이 있으면 시작 때 받은 옛 링크 대신 그 링크로 깐다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nprintf %s "$PLATFORM_APP" > "$AUTHORING_GATE3_DIR/app.txt"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    const 링크파일 = join(트리, 'app-link.txt');
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리), AUTHORING_APP_FILE: 링크파일,
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: 'https://qa.test/api/builds/1/apk?exp=1&sig=old', PLATFORM_BASE_URL: 'http://qa.g.test',
    };

    await 폰실행('앱', 'g', 트리, env);
    expect(readFileSync(join(결과폴더, 'app.txt'), 'utf8')).toBe(env.PLATFORM_APP);

    writeFileSync(링크파일, 'https://qa.test/api/builds/1/apk?exp=2&sig=new\n');
    await 폰실행('앱', 'g', 트리, env);
    expect(readFileSync(join(결과폴더, 'app.txt'), 'utf8')).toBe('https://qa.test/api/builds/1/apk?exp=2&sig=new');
  });

  it('계획으로 묶음이 둘이고 폰마다 계정이 있으면 빈 폰을 더 잡아 묶음마다 계정을 나눠 돌고, 다른 폰과 겹치지 않고 묶음 맨 앞에서 빨간 케이스는 혼자 다시 돌지 않고 같은 계정으로 다른 폰에서 한 번 다시 돌려 폰 차이로 가른다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-003.spec.ts'), 게임케이스.replace('G-FN-001', 'G-FN-003'));
    writeFileSync(join(트리, 'tests', 'g', 'device-plan.json'), JSON.stringify({ data: [], units: [{ id: 'G-FN-001', reads: [], writes: [], seed: false }, { id: 'G-FN-003', reads: [], writes: [], seed: false }] }));
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    // 가짜 Playwright — 받은 케이스마다 결과를 쓰고, 폰 번호 · 일반 회원 아이디를 남긴다. red-<폰> 파일에 적힌 케이스는 그 폰에서 Fail 하고, 다른 폰 케이스가 끝난 뒤에 돌아 겹치지 않는다
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
const 폴더 = process.env.AUTHORING_GATE3_DIR;
const 폰 = process.env.PLATFORM_DEVICE_UDID;
const 빨강 = existsSync(폴더 + '/red-' + 폰) ? readFileSync(폴더 + '/red-' + 폰, 'utf8') : '';
const 아이디 = JSON.parse(process.env.PLATFORM_ACCOUNTS).find((a) => a.role === '일반 회원').loginId;
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
if (파일들.some((f) => 빨강.includes(f))) {
  const 시한 = Date.now() + 5000;
  while (!existsSync(폴더 + '/G-FN-001-완료') && Date.now() < 시한) await new Promise((r) => setTimeout(r, 20));
  await new Promise((r) => setTimeout(r, 100));
}
const 시작 = new Date().toISOString();
appendFileSync(폴더 + '/runs.txt', 폰 + ' ' + 아이디 + ' ' + 파일들.join(',') + '\\n');
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: 시작 }, suites: 파일들.map((file) => ({ file, specs: [{ tests: [{ projectName: 'android', status: 빨강.includes(file) ? 'unexpected' : 'expected', results: [{ duration: 1, startTime: 시작, ...(빨강.includes(file) ? { error: { message: '로그인 승인 화면을 못 찾았다' } } : {}) }] }] }] })) }));
if (파일들.includes('g/G-FN-001.spec.ts')) writeFileSync(폴더 + '/G-FN-001-완료', '');
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    writeFileSync(join(결과폴더, 'red-RF9R408GKRR'), 'g/G-FN-003.spec.ts');
    const 잡힘 = new Set<string>();
    const 팜 = vi.fn(async (주소: string, 설정?: RequestInit) => {
      if (주소.endsWith('/api/devices/acquire')) {
        if (잡힘.has('RF9R408GKRR')) return new Response('{"value":{"refused":"빈 폰 없음"}}', { status: 409 });
        잡힘.add('RF9R408GKRR');
        return new Response(JSON.stringify({ value: { held: { serial: 'RF9R408GKRR' } } }), { status: 200 });
      }
      const 폰 = /devices\/([^/]+)\/hold/.exec(주소)?.[1];
      if (폰 !== undefined && 설정?.method === 'DELETE') {
        잡힘.delete(폰);
        return new Response('{}', { status: 200 });
      }
      const 폰들 = [
        { serial: 'R3CR10TCVCD', state: 'OCCUPIED', marketName: 'Galaxy S21+ 5G' },
        { serial: 'RF9R408GKRR', state: 잡힘.has('RF9R408GKRR') ? 'OCCUPIED' : 'IDLE', marketName: 'Galaxy A32' },
      ];
      return new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? 폰들.filter((p) => p.state === 'IDLE') : 폰들 } }), { status: 200 });
    });
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리),
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk',
      PLATFORM_ACCOUNTS: JSON.stringify([
        { baseUrl: 'http://qa.g.test', role: '일반 회원', loginId: 'qa_user1', loginPassword: 'pw-123456' },
        { baseUrl: 'http://qa.g.test', role: '일반 회원 2', loginId: 'qa_par2', loginPassword: 'pw-654321' },
      ]),
    };

    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(3);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n').sort()).toEqual(['R3CR10TCVCD qa_user1 g/G-FN-001.spec.ts', 'RF9R408GKRR qa_par2 g/G-FN-003.spec.ts']);
    expect(잡힘.size).toBe(0);
    expect(existsSync(join(트리, '.appium-cli', 'held-RF9R408GKRR'))).toBe(false);

    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(1);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n').at(-1)).toBe('R3CR10TCVCD qa_par2 g/G-FN-003.spec.ts');
    expect(말.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/폰 차이 1건[\s\S]*G-FN-003\.spec\.ts \(Galaxy A32 RF9R408GKRR 에서만 Fail\): 로그인 승인 화면을 못 찾았다/);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-003.spec.ts'], '앱')).toEqual(['⚠️ 폰마다 결과가 다른 앱 케이스 1개 — g/G-FN-003.spec.ts(RF9R408GKRR 에서만 Fail)']);
  });

  it('두 디바이스에서 서로 다른 파일 셋이 연결이 끊겨 Fail 하면 다른 디바이스로 다시 볼 차례여도 혼자 · 다른 디바이스로 다시 실행하지 않고 1 을 반환한다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 아이디들 = ['G-FN-001', 'G-FN-003', 'G-FN-004'];
    for (const id of 아이디들.slice(1)) writeFileSync(join(트리, 'tests', 'g', `${id}.spec.ts`), 게임케이스.replace('G-FN-001', id));
    writeFileSync(join(트리, 'tests', 'g', 'device-plan.json'), JSON.stringify({ data: [], units: 아이디들.map((id) => ({ id, reads: [], writes: [], seed: false })) }));
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, writeFileSync } from 'node:fs';
const 오류들 = { 'g/G-FN-001.spec.ts': 'socket hang up', 'g/G-FN-003.spec.ts': 'connect ECONNREFUSED 10.0.0.5:8080', 'g/G-FN-004.spec.ts': 'WebDriverError: A session is either terminated or not started' };
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
const 시작 = new Date().toISOString();
appendFileSync(process.env.AUTHORING_GATE3_DIR + '/runs.txt', 파일들.join(',') + '\\n');
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: 시작 }, suites: 파일들.map((file) => ({ file, specs: [{ tests: [{ projectName: 'android', status: 'unexpected', results: [{ duration: 1, startTime: 시작, error: { message: 오류들[file] } }] }] }] })) }));
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    const 잡힘 = new Set<string>();
    const 팜 = vi.fn(async (주소: string, 설정?: RequestInit) => {
      if (주소.endsWith('/api/devices/acquire')) {
        if (잡힘.has('RF9R408GKRR')) return new Response('{"value":{"refused":"빈 폰 없음"}}', { status: 409 });
        잡힘.add('RF9R408GKRR');
        return new Response(JSON.stringify({ value: { held: { serial: 'RF9R408GKRR' } } }), { status: 200 });
      }
      const 폰 = /devices\/([^/]+)\/hold/.exec(주소)?.[1];
      if (폰 !== undefined && 설정?.method === 'DELETE') {
        잡힘.delete(폰);
        return new Response('{}', { status: 200 });
      }
      const 폰들 = [
        { serial: 'R3CR10TCVCD', state: 'OCCUPIED', marketName: 'Galaxy S21+ 5G' },
        { serial: 'RF9R408GKRR', state: 잡힘.has('RF9R408GKRR') ? 'OCCUPIED' : 'IDLE', marketName: 'Galaxy A32' },
      ];
      return new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? 폰들.filter((p) => p.state === 'IDLE') : 폰들 } }), { status: 200 });
    });
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리),
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk',
      PLATFORM_ACCOUNTS: JSON.stringify([
        { baseUrl: 'http://qa.g.test', role: '일반 회원', loginId: 'qa_user1', loginPassword: 'pw-123456' },
        { baseUrl: 'http://qa.g.test', role: '일반 회원 2', loginId: 'qa_par2', loginPassword: 'pw-654321' },
      ]),
    };

    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(1);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n').flatMap((줄) => 줄.split(',')).sort()).toEqual(아이디들.map((id) => `g/${id}.spec.ts`));
    expect(말.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/서로 다른 케이스 3건이 같은 이유\(연결이 끊김\)로 Fail/);
  });

  it('도중에 끊긴 폰의 기록은 버리고, 계획이 없으면 한 묶음이라 한 대로 돈다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nfor a; do case "$a" in tests/*) f="\${a#tests/}";; esac; done\nprintf '{"config":{},"stats":{"startTime":"%s"},"suites":[{"file":"%s","specs":[{"tests":[{"projectName":"android","status":"unexpected","results":[{"duration":1000,"error":{"message":"세션이 끊겼다"}}]}]}]}]}' "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$f" > "$PLAYWRIGHT_JSON_OUTPUT_FILE"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    let 뽑힘 = false;
    const 팜 = vi.fn(async (주소: string) => {
      const 폰들 = [{ serial: 'R3CR10TCVCD', state: 뽑힘 ? 'OFFLINE' : 'OCCUPIED' }];
      뽑힘 = 주소.endsWith('/api/devices?status=idle') || 뽑힘;
      return new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? [] : 폰들 } }), { status: 200 });
    });
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리),
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test',
    };

    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(3);
    const 찍힌 = 말.mock.calls.map((c) => String(c[0])).join('\n');
    expect(찍힌).toMatch(/디바이스 한 대로 실행한다\(실행할 파일 하나\)/);
    expect(찍힌).toMatch(/도중에 끊긴 폰 R3CR10TCVCD — 그 폰 기록은 버렸다/);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'], '앱')).toEqual(['**⚠️ 폰에서 돌려 보지 않은 앱 케이스 1개 / 이번에 닿은 1개** — 정식 실행에서 처음 돈다 · g/G-FN-001.spec.ts']);
  });

  it('프로시저마다 따로 띄워 완료될 때마다 Fail 줄을 남기고, 디바이스가 도중에 끊기면 끊긴 뒤의 기록만 판정에서 뺀다. 앞서 완료한 파일의 결과는 남는다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-003.spec.ts'), 게임케이스.replace('G-FN-001', 'G-FN-003'));
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
const 파일 = process.argv.slice(2).find((a) => a.startsWith('tests/')).slice(6);
const 빨강 = process.env.AUTHORING_GATE3_DIR + '/gate3-app-빨강.jsonl';
appendFileSync(process.env.AUTHORING_GATE3_DIR + '/runs.txt', 파일 + ' ' + (existsSync(빨강) ? readFileSync(빨강, 'utf8').trim().split('\\n').length : 0) + '\\n');
const 시험 = 파일.endsWith('001.spec.ts') ? { projectName: 'android', status: 'unexpected', results: [{ duration: 1000, error: { message: '골드가 0 이다' } }] } : { projectName: 'android', status: 'expected', results: [{ duration: 1000 }] };
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: new Date().toISOString() }, suites: [{ file: 파일, specs: [{ tests: [시험] }] }] }));
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    // 두 번째 파일이 돈 뒤로 디바이스가 끊긴다
    const 팜 = vi.fn(async (주소: string) => {
      const 끊김 = existsSync(join(결과폴더, 'runs.txt')) && readFileSync(join(결과폴더, 'runs.txt'), 'utf8').includes('G-FN-003');
      return new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? [] : [{ serial: 'R3CR10TCVCD', state: 끊김 ? 'OFFLINE' : 'OCCUPIED' }] } }), { status: 200 });
    });
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리),
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test',
    };

    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(3);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n')).toEqual(['g/G-FN-001.spec.ts 0', 'g/G-FN-003.spec.ts 1']);
    expect(빨강줄읽기(결과폴더, 'gate3-app').map((x) => [x.파일, x.오류])).toEqual([['g/G-FN-001.spec.ts', '골드가 0 이다']]);
    expect(말.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/도중에 끊긴 폰 R3CR10TCVCD — 그 폰 기록은 버렸다/);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-003.spec.ts'], '앱')).toEqual([
      '**⚠️ 폰에서 돌려 보지 않은 앱 케이스 1개 / 이번에 닿은 2개** — 정식 실행에서 처음 돈다 · g/G-FN-003.spec.ts',
      '⚠️ 폰에서 Fail 한 앱 케이스 1개 — g/G-FN-001.spec.ts',
      '⚠️ 디바이스 한 대로만 실행한 부름이 있다 · 실행할 파일이 모두 한 묶음',
    ]);
  });

  it('결과 파일을 못 남긴 프로시저도 디바이스 끊김을 확인하고, 끊겼으면 그 디바이스에서 남은 프로시저를 더 실행하지 않는다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-003.spec.ts'), 게임케이스.replace('G-FN-001', 'G-FN-003'));
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nfor a; do case "$a" in tests/*) echo "\${a#tests/}" >> "$AUTHORING_GATE3_DIR/runs.txt";; esac; done\nexit 1\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    const 팜 = vi.fn(async (주소: string) => {
      const 끊김 = existsSync(join(결과폴더, 'runs.txt'));
      return new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? [] : [{ serial: 'R3CR10TCVCD', state: 끊김 ? 'OFFLINE' : 'OCCUPIED' }] } }), { status: 200 });
    });
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리),
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test',
    };

    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(3);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n')).toEqual(['g/G-FN-001.spec.ts']);
    expect(말.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/도중에 끊긴 폰 R3CR10TCVCD — 그 폰 기록은 버렸다/);
  });

  it('다른 디바이스와 겹치지 않고 Fail 한 프로시저는 그 묶음의 맨 앞이면 혼자 다시 실행하지 않고, 맨 앞이 아니면 순서 확인으로 한 번 더 실행한다. 순서 확인이 그 한 번이라 다음 부름에서는 맨 앞 케이스만 다른 디바이스로 다시 본다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-003.spec.ts'), 게임케이스.replace('G-FN-001', 'G-FN-003'));
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-005.spec.ts'), 게임케이스.replace('G-FN-001', 'G-FN-005'));
    writeFileSync(join(트리, 'tests', 'g', 'device-plan.json'), JSON.stringify({ data: [{ name: 'X', note: '' }, { name: 'Y', note: '' }], units: [{ id: 'G-FN-001', reads: [], writes: ['X'], seed: false }, { id: 'G-FN-003', reads: [], writes: ['X'], seed: false }, { id: 'G-FN-005', reads: [], writes: ['Y'], seed: false }] }));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
const 폴더 = process.env.AUTHORING_GATE3_DIR;
const 파일 = process.argv.slice(2).find((a) => a.startsWith('tests/')).slice(6);
const 빨강 = !파일.endsWith('G-FN-005.spec.ts');
if (빨강) {
  const 시한 = Date.now() + 5000;
  while (!existsSync(폴더 + '/G-FN-005-완료') && Date.now() < 시한) await new Promise((r) => setTimeout(r, 20));
  await new Promise((r) => setTimeout(r, 100));
}
const 시작 = new Date().toISOString();
appendFileSync(폴더 + '/runs.txt', 파일 + '\\n');
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: 시작 }, suites: [{ file: 파일, specs: [{ tests: [{ projectName: 'android', status: 빨강 ? 'unexpected' : 'expected', results: [{ duration: 1, startTime: 시작, ...(빨강 ? { error: { message: '골드가 0 이다' } } : {}) }] }] }] }] }));
if (!빨강) writeFileSync(폴더 + '/G-FN-005-완료', '');
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    const 잡힘 = new Set<string>();
    const 팜 = vi.fn(async (주소: string, 설정?: RequestInit) => {
      if (주소.endsWith('/api/devices/acquire')) {
        if (잡힘.has('RF9R408GKRR')) return new Response('{"value":{"refused":"빈 폰 없음"}}', { status: 409 });
        잡힘.add('RF9R408GKRR');
        return new Response(JSON.stringify({ value: { held: { serial: 'RF9R408GKRR' } } }), { status: 200 });
      }
      const 폰 = /devices\/([^/]+)\/hold/.exec(주소)?.[1];
      if (폰 !== undefined && 설정?.method === 'DELETE') {
        잡힘.delete(폰);
        return new Response('{}', { status: 200 });
      }
      const 폰들 = [{ serial: 'R3CR10TCVCD', state: 'OCCUPIED' }, { serial: 'RF9R408GKRR', state: 잡힘.has('RF9R408GKRR') ? 'OCCUPIED' : 'IDLE' }];
      return new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? 폰들.filter((p) => p.state === 'IDLE') : 폰들 } }), { status: 200 });
    });
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리),
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk',
      PLATFORM_ACCOUNTS: JSON.stringify([
        { baseUrl: 'http://qa.g.test', role: '일반 회원', loginId: 'qa_user1', loginPassword: 'pw-123456' },
        { baseUrl: 'http://qa.g.test', role: '일반 회원 2', loginId: 'qa_par2', loginPassword: 'pw-654321' },
      ]),
    };

    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(3);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n').sort()).toEqual(['g/G-FN-001.spec.ts', 'g/G-FN-003.spec.ts', 'g/G-FN-003.spec.ts', 'g/G-FN-005.spec.ts']);
    expect(readdirSync(결과폴더).filter((n) => /_순서~.+\.json$/.test(n))).toHaveLength(1);

    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(1);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n').slice(4)).toEqual(['g/G-FN-001.spec.ts']);
  });

  it('PC 게임은 잡은 PC 한 대에서 선언한 윈도우 값마다 따로 돌고(패드 값은 PLATFORM_PAD) 덤 폰을 안 잡으며, 패드 하나에서만 빨간 케이스를 가른다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-001.spec.ts'), 게임케이스.replace("['android']", "['windows']"));
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-003.spec.ts'), 게임케이스.replace('G-FN-001', 'G-FN-003').replace("['android']", "['windows-ps5', 'windows-xbox']"));
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    // 가짜 Playwright — 프로젝트 · 패드 · 게임 이름 · PC 번호 · 케이스를 남기고, red-<패드> 파일에 적힌 케이스는 그 패드에서 Fail 한다
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
const 프로젝트 = process.argv.find((a) => a.startsWith('--project=')).slice(10);
const 패드 = process.env.PLATFORM_PAD;
const 빨강 = existsSync(process.env.AUTHORING_GATE3_DIR + '/red-' + 패드) ? readFileSync(process.env.AUTHORING_GATE3_DIR + '/red-' + 패드, 'utf8') : '';
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
appendFileSync(process.env.AUTHORING_GATE3_DIR + '/runs.txt', [프로젝트, 패드 || '-', process.env.PLATFORM_PC_GAME, process.env.PLATFORM_DEVICE_UDID, 파일들.join(',')].join(' ') + '\\n');
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: [{ projectName: 프로젝트, status: 빨강.includes(file) ? 'unexpected' : 'expected', results: [{ duration: 1000, ...(빨강.includes(file) ? { error: { message: 'Cross 그림이 안 떴다' } } : {}) }] }] }] })) }));
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.control-cli'));
    writeFileSync(join(트리, '.control-cli', 'held'), 'pc-pc1\n');
    writeFileSync(join(결과폴더, 'red-ps5'), 'g/G-FN-003.spec.ts');
    const 팜 = vi.fn(async (주소: string) => {
      if (주소.endsWith('/api/devices/acquire')) throw new Error('PC 게임은 덤 폰을 잡지 않는다');
      return new Response(JSON.stringify({ value: { devices: [{ serial: 'pc-pc1', state: 'OCCUPIED', platform: 'windows' }] } }), { status: 200 });
    });
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리), AUTHORING_GAME_DIR: 트리, AUTHORING_GAME_PLATFORM: 'windows',
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: 'https://qa.test/api/builds/7/apk?exp=1&sig=a', PLATFORM_BASE_URL: 'http://qa.g.test',
      PLATFORM_ACCOUNTS: JSON.stringify([
        { baseUrl: 'http://qa.g.test', role: '일반 회원', loginId: 'qa_user1', loginPassword: 'pw-123456' },
        { baseUrl: 'http://qa.g.test', role: '일반 회원 2', loginId: 'qa_par2', loginPassword: 'pw-654321' },
      ]),
    };

    expect(await 폰실행('게임', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/PLATFORM_PC_GAME=<이름>/);

    writeFileSync(join(트리, 'tests', 'g', 'G-FN-004.spec.ts'), 게임케이스.replace('G-FN-001', 'G-FN-004'));
    expect(await 폰실행('게임', 'g', 트리, { ...env, PLATFORM_PC_GAME: 'BossRoom' }, 팜 as unknown as typeof fetch)).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/윈도우 값이 없는 케이스 1건 — g\/G-FN-004\.spec\.ts/);
    rmSync(join(트리, 'tests', 'g', 'G-FN-004.spec.ts'));

    expect(await 폰실행('게임', 'g', 트리, { ...env, PLATFORM_PC_GAME: 'BossRoom' }, 팜 as unknown as typeof fetch)).toBe(1);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n')).toEqual([
      'windows - BossRoom pc-pc1 g/G-FN-001.spec.ts',
      'windows-ps5 ps5 BossRoom pc-pc1 g/G-FN-003.spec.ts',
      'windows-xbox xbox BossRoom pc-pc1 g/G-FN-003.spec.ts',
    ]);
    expect(말.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/G-FN-003\.spec\.ts \(PS5 패드 pc-pc1:ps5 에서만 Fail\): Cross 그림이 안 떴다/);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-003.spec.ts'])).toEqual(['⚠️ 폰마다 결과가 다른 게임 케이스 1개 — g/G-FN-003.spec.ts(pc-pc1:ps5 에서만 Fail)']);
  });

  it('묶음 도중에 PC 잡기 30분이 끝나 팜이 409 로 거절한 묶음은 빨강으로 안 세고 버리며, 다시 잡으라고 2 로 끝난다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-001.spec.ts'), 게임케이스.replace("['android']", "['windows']"));
    const 쓴때 = new Date(Date.now() - 60_000);
    utimesSync(join(트리, 'tests', 'g', 'G-FN-001.spec.ts'), 쓴때, 쓴때);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nfor a; do case "$a" in tests/*) f="\${a#tests/}";; esac; done\nprintf '{"config":{},"stats":{"startTime":"%s"},"suites":[{"file":"%s","specs":[{"tests":[{"projectName":"windows","status":"unexpected","results":[{"duration":1000,"error":{"message":"https://vision.test 이 HTTP 409 로 답했습니다: 잡은 기기가 아닙니다 — 잡은 사람만 게임을 다룹니다"}}]}]}]}]}' "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$f" > "$PLAYWRIGHT_JSON_OUTPUT_FILE"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.control-cli'));
    writeFileSync(join(트리, '.control-cli', 'held'), 'pc-pc1\n');
    let 상태 = 'IDLE';
    const 팜 = vi.fn(async () => new Response(JSON.stringify({ value: { devices: [{ serial: 'pc-pc1', state: 상태, platform: 'windows' }] } }), { status: 200 }));
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리), AUTHORING_GAME_DIR: 트리, AUTHORING_GAME_PLATFORM: 'windows',
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/zip/g.zip', PLATFORM_BASE_URL: 'http://qa.g.test', PLATFORM_PC_GAME: 'BossRoom',
    };

    expect(await 폰실행('게임', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/잡기가 풀린 PC pc-pc1[\s\S]*npx control-cli release[\s\S]*hold --pc --minutes 30/);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'])).toEqual(['**⚠️ 폰에서 돌려 보지 않은 게임 케이스 1개 / 이번에 닿은 1개** — 정식 실행에서 처음 돈다 · g/G-FN-001.spec.ts']);

    상태 = 'OCCUPIED';
    expect(await 폰실행('게임', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(1);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts'])[0]).toMatch(/Fail 한 게임 케이스 1개/);
  });

  it('앞 기록이 케이스마다 10분 걸린 PC 케이스 둘도 이번 부름에 다 돌고, 파일마다 띄운 Playwright 전체 상한은 7분 30초가 아니라 케이스 수 × PC 케이스 한도이며, 도는 동안 잡은 PC 를 늘린다', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-001.spec.ts'), 게임케이스.replace("['android']", "['windows']"));
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-003.spec.ts'), 게임케이스.replace('G-FN-001', 'G-FN-003').replace("['android']", "['windows']"));
    // 이번 대상이 아닌 케이스의 앞 기록 — 한 회차에 10분이 걸렸다
    writeFileSync(join(결과폴더, 'gate3-game-1.json'), JSON.stringify({ config: {}, stats: { startTime: '2026-01-01T00:00:00.000Z' }, suites: [{ file: 'g/G-FN-009.spec.ts', specs: [{ tests: [{ projectName: 'windows', status: 'expected', results: [{ duration: 600_000 }] }] }] }] }));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, writeFileSync } from 'node:fs';
const 상한 = process.argv.find((a) => a.startsWith('--global-timeout=')).slice(17);
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
appendFileSync(process.env.AUTHORING_GATE3_DIR + '/runs.txt', 상한 + ' ' + 파일들.join(',') + '\\n');
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: [{ projectName: 'windows', status: 'expected', results: [{ duration: 1000 }] }] }] })) }));
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.control-cli'));
    writeFileSync(join(트리, '.control-cli', 'held'), 'pc-pc1\n');
    const 옛때 = new Date(Date.now() - 20 * 60_000);
    utimesSync(join(트리, '.control-cli', 'held'), 옛때, 옛때);
    const 팜 = vi.fn(async (_주소: string, _설정?: RequestInit) => new Response(JSON.stringify({ value: { devices: [{ serial: 'pc-pc1', state: 'OCCUPIED', platform: 'windows' }] } }), { status: 200 }));
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리), AUTHORING_GAME_DIR: 트리, AUTHORING_GAME_PLATFORM: 'windows',
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/zip/g.zip', PLATFORM_BASE_URL: 'http://qa.g.test', PLATFORM_PC_GAME: 'BossRoom', PLATFORM_APPIUM_TOKEN: 'farm-token',
    };

    expect(await 폰실행('게임', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(0);
    const 줄들 = readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n').map((l) => l.split(' '));
    expect(줄들.map(([, 파일]) => 파일)).toEqual(['g/G-FN-001.spec.ts', 'g/G-FN-003.spec.ts']);
    for (const [상한] of 줄들) expect(Number(상한)).toBeGreaterThanOrEqual(600_000);
    const 늘림 = 팜.mock.calls.find(([주소]) => 주소.endsWith('/api/devices/pc-pc1/hold/extend'));
    expect(늘림?.[1]?.headers).toEqual({ authorization: 'Bearer farm-token' });
    expect(Date.now() - statSync(join(트리, '.control-cli', 'held')).mtimeMs).toBeLessThan(60_000);
  });

  it('이번에 닿은 게임 케이스가 없으면 폰 없이 0', async () => {
    const { 트리, 결과폴더 } = 트리만들기();
    rmSync(join(트리, 'tests', 'g', 'G-FN-001.spec.ts'));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 폰실행('게임', 'g', 트리, { AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록(트리), AUTHORING_GAME_DIR: 트리 })).toBe(0);
  });
});

describe('앱줄주소 — 게임 케이스가 갈 서버', () => {
  it('어드민 키 줄 주소가 먼저, 없으면 계정 맨 앞(앱 줄) 주소, 둘 다 없거나 깨졌으면 null', () => {
    const 계정 = JSON.stringify([{ baseUrl: 'http://qa.g.test', role: '일반 회원' }, { baseUrl: 'http://dev.g.test', role: '일반 회원' }]);
    expect(앱줄주소({ PLATFORM_BASE_URL: 'http://key.g.test', PLATFORM_ACCOUNTS: 계정 })).toBe('http://key.g.test');
    expect(앱줄주소({ PLATFORM_ACCOUNTS: 계정 })).toBe('http://qa.g.test');
    expect(앱줄주소({})).toBeNull();
    expect(앱줄주소({ PLATFORM_ACCOUNTS: '[{' })).toBeNull();
  });

  it('앱은 계정 맨 앞(앱 줄)이 AI 가 붙인 주소보다 먼저, 계정이 없으면 붙인 주소', () => {
    const 계정 = JSON.stringify([{ baseUrl: 'http://qa.g.test', role: '일반 회원' }]);
    expect(앱줄주소({ PLATFORM_BASE_URL: 'http://dev.g.test', PLATFORM_ACCOUNTS: 계정 }, true)).toBe('http://qa.g.test');
    expect(앱줄주소({ PLATFORM_BASE_URL: 'http://dev.g.test' }, true)).toBe('http://dev.g.test');
    expect(앱줄주소({}, true)).toBeNull();
  });
});

describe('기록남기며비우기 — 이어하기가 폰 돌려 보기 기록도 넘긴다', () => {
  it('gate3-game · gate3-app 기록이 남는다 — 안 남기면 다 돈 폰 케이스를 또 돌린다', () => {
    const { 결과폴더 } = 트리만들기();
    writeFileSync(join(결과폴더, 'gate3-game-1.json'), '{}');
    writeFileSync(join(결과폴더, 'gate3-app-1.json'), '{}');
    writeFileSync(join(결과폴더, 'file-times.json'), '{}');
    writeFileSync(join(결과폴더, 'cache.bin'), 'x');
    expect(기록남기며비우기(결과폴더, () => {
      rmSync(결과폴더, { recursive: true });
      mkdirSync(결과폴더);
    })).toBe(3);
  });
});

describe('앱케이스말 — 마지막 돌려 보기가 앱 케이스를 뺄 때', () => {
  it('게임 작성이면 게임 종류, 팜이 붙은 앱 작성이면 앱 종류 명령을 가리키고, 아니면 폰이 없다고 한다', () => {
    expect(앱케이스말(['g/A.spec.ts'], 'g', { AUTHORING_GAME_DIR: '/자료' })).toMatch(/authoring:run -- 게임 g/);
    expect(앱케이스말(['g/A.spec.ts'], 'g', { PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/a.apk' })).toMatch(/authoring:run -- 앱 g/);
    expect(앱케이스말(['g/A.spec.ts'], 'g', {})).toBe('[돌려 보기] 앱 케이스 1건은 폰이 없어 안 돌린다 — g/A.spec.ts');
  });
});
