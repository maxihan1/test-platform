// 폰 돌려 보기를 나누기 계획대로 — 고른 디바이스만 잡기 · AI 가 만든 계정 · 같이 돌면 실패하고 혼자 통과하면 계획 고치기 · 멀티 디바이스 케이스 두 대 (도메인/작성 §3.6 "★ 멀티 디바이스")
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 사건적기 } from './authoring-phone-plan.js';
import { 폰끝검사, 폰실행 } from './authoring-run3-game.js';
import type { 돌린판 } from './authoring-gate3.js';
import { Fail기록말, 같이붙이기, 나누기사건줄, 실제구간으로, 한대이유, 혼자다시보기 } from './authoring-run3-plan.js';
import { 빨강줄읽기 } from './authoring-proc-rerun.js';

const 케이스 = (tcId: string, 더 = '') => `defineCase({ tcId: '${tcId}', platforms: ['android']${더} }, async ({ app }) => { await app.tap('Start'); });`;

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

/**
 * 가짜 Playwright — 도는 동안 `running-<폰>` 표시를 두고, 다른 폰 표시가 보이면 `같이빨강` 에 적힌 파일을 Fail 로 낸다. `혼자빨강` 에 적힌 파일은 늘 Fail 이다.
 * 폰 번호 · 둘째 폰 · 일반 회원 아이디 · 파일을 runs.txt 에 남긴다
 */
function 트리만들기(파일들: Record<string, string>): { 트리: string; 결과폴더: string; 자료: string; env: Record<string, string> } {
  const 트리 = mkdtempSync(join(tmpdir(), 'run3-plan-'));
  자리들.push(트리);
  mkdirSync(join(트리, 'tests', 'g'), { recursive: true });
  for (const [이름, 글] of Object.entries(파일들)) writeFileSync(join(트리, 'tests', 'g', 이름), 글);
  const 결과폴더 = join(트리, 'gate3');
  const 자료 = join(트리, '자료');
  mkdirSync(결과폴더);
  mkdirSync(join(자료, 'out'), { recursive: true });
  const 가짜 = join(트리, 'bin');
  mkdirSync(가짜);
  writeFileSync(
    join(가짜, 'pw.mjs'),
    `import { appendFileSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const 폴더 = process.env.AUTHORING_GATE3_DIR;
const 폰 = process.env.PLATFORM_DEVICE_UDID;
const 아이디 = JSON.parse(process.env.PLATFORM_ACCOUNTS).find((a) => a.role === '일반 회원').loginId;
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
const 같이빨강 = existsSync(폴더 + '/같이빨강') ? readFileSync(폴더 + '/같이빨강', 'utf8') : '';
const 혼자빨강 = existsSync(폴더 + '/혼자빨강') ? readFileSync(폴더 + '/혼자빨강', 'utf8') : '';
writeFileSync(폴더 + '/running-' + 폰, '');
const 시작 = Date.now();
const 남이도나 = () => readdirSync(폴더).some((n) => n.startsWith('running-') && n !== 'running-' + 폰);
let 같이 = 남이도나();
while (같이빨강 !== '' && !같이 && Date.now() - 시작 < 2000) {
  await new Promise((r) => setTimeout(r, 50));
  같이 = 남이도나();
}
if (같이) await new Promise((r) => setTimeout(r, 500));
appendFileSync(폴더 + '/runs.txt', [폰, process.env.PLATFORM_DEVICE_UDID2 || '-', 아이디, 파일들.join(',')].join(' ') + '\\n');
if (process.env.PLATFORM_DEVICE_UDID2 && existsSync(폴더 + '/둘째안붙음')) {
  rmSync(폴더 + '/running-' + 폰);
  process.exit(1);
}
const 빨강 = (f) => (같이 && 같이빨강.includes(f)) || 혼자빨강.includes(f);
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: new Date(시작).toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: [{ projectName: 'android', status: 빨강(file) ? 'unexpected' : 'expected', results: [{ duration: Date.now() - 시작, startTime: new Date(시작).toISOString(), ...(빨강(file) ? { error: { message: '팔로우 수가 다르다' } } : {}) }] }] }] })) }));
rmSync(폴더 + '/running-' + 폰);
`,
  );
  writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
  mkdirSync(join(트리, '.appium-cli'));
  writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
  const 기준목록 = join(트리, 'base.z');
  writeFileSync(기준목록, '');
  const env = {
    PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록, AUTHORING_APP_DIR: 자료,
    PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk',
  };
  return { 트리, 결과폴더, 자료, env };
}

/** 가짜 팜 — R3CR 는 AI 가 잡은 폰, 나머지는 빈 폰. 번호 잡기 · 조건 잡기 · 놓기를 센다 */
function 팜만들기(빈것: string[]) {
  const 잡힘 = new Set<string>();
  const 불림: string[] = [];
  const 부르기 = vi.fn(async (주소: string, 설정?: RequestInit) => {
    const 방법 = 설정?.method ?? 'GET';
    불림.push(`${방법} ${주소.replace('http://farm.test', '')}`);
    if (주소.endsWith('/api/devices/acquire')) {
      const 폰 = 빈것.find((p) => !잡힘.has(p));
      if (폰 === undefined) return new Response('{"value":{"refused":"빈 폰 없음"}}', { status: 409 });
      잡힘.add(폰);
      return new Response(JSON.stringify({ value: { held: { serial: 폰 } } }), { status: 200 });
    }
    const 폰 = /devices\/([^/]+)\/hold$/.exec(주소)?.[1];
    if (폰 !== undefined && 방법 === 'DELETE') {
      잡힘.delete(폰);
      return new Response('{}', { status: 200 });
    }
    if (폰 !== undefined && 방법 === 'POST') {
      if (잡힘.has(폰)) return new Response('{"value":{"refused":"사용 중"}}', { status: 409 });
      잡힘.add(폰);
      return new Response('{"held":{}}', { status: 200 });
    }
    const 폰들 = [{ serial: 'R3CR10TCVCD', state: 'OCCUPIED' }, ...빈것.map((serial) => ({ serial, state: 잡힘.has(serial) ? 'OCCUPIED' : 'IDLE' }))];
    return new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? 폰들.filter((p) => p.state === 'IDLE') : 폰들 } }), { status: 200 });
  });
  return { 부르기: 부르기 as unknown as typeof fetch, 잡힘, 불림 };
}

const 줄 = (id: string) => ({ id, reads: [], writes: [], seed: false });

describe('폰실행 — 나누기 계획대로', () => {
  it('고른 디바이스만 번호로 잡고 AI 가 만든 계정으로 둘째 묶음을 돌리며, 같이 돌면 Fail 하고 혼자 Pass 면 계획 틀림으로 계획을 고친다', async () => {
    const { 트리, 결과폴더, 자료, env } = 트리만들기({ 'G-FN-001.spec.ts': 케이스('G-FN-001'), 'G-FN-003.spec.ts': 케이스('G-FN-003') });
    writeFileSync(join(트리, 'tests', 'g', 'device-plan.json'), JSON.stringify({ data: [], units: [줄('G-FN-001'), 줄('G-FN-003')] }));
    writeFileSync(join(자료, 'out', 'accounts-made.json'), JSON.stringify([{ loginId: 'ai_made1', password: 'pw-made-111' }]));
    writeFileSync(join(결과폴더, '같이빨강'), 'g/G-FN-003.spec.ts');
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 팜 = 팜만들기(['RZ8N00000AA', 'RF9R408GKRR']);

    const 코드 = await 폰실행('앱', 'g', 트리, {
      ...env, AUTHORING_DEVICES: 'RF9R408GKRR', AUTHORING_REQUEST: '77',
      PLATFORM_ACCOUNTS: JSON.stringify([{ baseUrl: 'http://qa.g.test', role: '일반 회원', loginId: 'qa_user1', loginPassword: 'pw-123456' }]),
    }, 팜.부르기);

    expect(코드).toBe(0);
    expect(팜.불림.filter((c) => c.startsWith('POST') && !c.endsWith('/extend'))).toEqual(['POST /api/devices/RF9R408GKRR/hold']);
    expect(팜.잡힘.size).toBe(0);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n').sort()).toEqual([
      'R3CR10TCVCD - qa_user1 g/G-FN-001.spec.ts',
      'RF9R408GKRR - ai_made1 g/G-FN-003.spec.ts',
      'RF9R408GKRR - ai_made1 g/G-FN-003.spec.ts',
    ]);
    expect(JSON.parse(readFileSync(join(트리, 'tests', 'g', 'device-plan.json'), 'utf8'))).toEqual({
      data: [{ name: '같이 돌면 실패 #77-1', note: 'G-FN-003 가 같이 돌다 실패하고 혼자 통과 · 작성 #77' }],
      units: [{ ...줄('G-FN-001'), writes: ['같이 돌면 실패 #77-1'] }, { ...줄('G-FN-003'), writes: ['같이 돌면 실패 #77-1'] }],
    });
    expect(말.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/계획 틀림 1건\(묶음을 합침\)/);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-003.spec.ts'], '앱')).toEqual([
      '⚠️ 계획 틀림 1건(묶음을 합침) — 같이 돌면 Fail 하고 혼자는 Pass 라 device-plan.json 에 "같이 돌면 실패" 데이터를 더했다 · g/G-FN-003.spec.ts',
    ]);
    // 같이 실행하다 난 Fail 줄에는 그때 다른 디바이스에서 실행하던 파일이 붙고, 혼자 다시 실행한 줄에는 없다 (AHI-F1-07)
    expect(빨강줄읽기(결과폴더, 'gate3-app').filter((x) => x.파일 === 'g/G-FN-003.spec.ts').map((x) => [x.오류 === null, x.같이])).toEqual([[false, ['g/G-FN-001.spec.ts']], [true, undefined]]);
  });

  it('테스트 수정 묶음은 혼자 다시 보지 않아 같이 실행하다 난 Fail 밑에 그때 다른 디바이스에서 실행하던 파일을 찍고, 다음 고장 내 보기 Fail 밑에는 앞 부름 것을 찍지 않는다 (AHI-F1-07)', async () => {
    const { 트리, 결과폴더, 자료, env } = 트리만들기({ 'G-FN-001.spec.ts': 케이스('G-FN-001'), 'G-FN-003.spec.ts': 케이스('G-FN-003') });
    writeFileSync(join(트리, 'tests', 'g', 'device-plan.json'), JSON.stringify({ data: [], units: [줄('G-FN-001'), 줄('G-FN-003')] }));
    writeFileSync(join(자료, 'out', 'accounts-made.json'), JSON.stringify([{ loginId: 'ai_made1', password: 'pw-made-111' }]));
    writeFileSync(join(결과폴더, '같이빨강'), 'g/G-FN-003.spec.ts');
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 찍은 = () => 말.mock.calls.map((c) => String(c[0])).join('\n');
    const 팜 = 팜만들기(['RZ8N00000AA', 'RF9R408GKRR']);
    const 묶음env = {
      ...env, AUTHORING_DEVICES: 'RF9R408GKRR', AUTHORING_REQUEST: '78', AUTHORING_TEST_FIX: '1',
      PLATFORM_ACCOUNTS: JSON.stringify([{ baseUrl: 'http://qa.g.test', role: '일반 회원', loginId: 'qa_user1', loginPassword: 'pw-123456' }]),
    };

    await 폰실행('앱', 'g', 트리, 묶음env, 팜.부르기);
    expect(찍은()).toContain('- g/G-FN-003.spec.ts: 팔로우 수가 다르다\n  요소를 못 찾음 · 그때 다른 디바이스에서 실행 중 g/G-FN-001.spec.ts\n');
    말.mockClear();
    rmSync(join(결과폴더, '같이빨강'));
    writeFileSync(join(결과폴더, '혼자빨강'), 'g/G-FN-003.spec.ts');
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-003.spec.ts'), 케이스('G-FN-003').replace("'Start'", "'Stop'"));
    await 폰실행('앱', 'g', 트리, 묶음env, 팜.부르기, ['g/G-FN-003.spec.ts'], true);
    expect(찍은()).toContain('- g/G-FN-003.spec.ts: 팔로우 수가 다르다\n  요소를 못 찾음\n');
    expect(찍은()).not.toContain('그때 다른 디바이스에서 실행 중');
  });

  it('계정이 하나뿐이면 묶음이 둘이어도 한 대로 돌고 모자란 계정 수를 알린다', async () => {
    const { 트리, 결과폴더, env } = 트리만들기({ 'G-FN-001.spec.ts': 케이스('G-FN-001'), 'G-FN-003.spec.ts': 케이스('G-FN-003') });
    writeFileSync(join(트리, 'tests', 'g', 'device-plan.json'), JSON.stringify({ data: [], units: [줄('G-FN-001'), 줄('G-FN-003')] }));
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 팜 = 팜만들기(['RF9R408GKRR']);

    expect(await 폰실행('앱', 'g', 트리, { ...env, PLATFORM_ACCOUNTS: JSON.stringify([{ baseUrl: 'http://qa.g.test', role: '일반 회원', loginId: 'qa_user1', loginPassword: 'pw-123456' }]) }, 팜.부르기)).toBe(0);
    const 찍힌 = 말.mock.calls.map((c) => String(c[0])).join('\n');
    expect(찍힌).toMatch(/계정이 모자라 묶음 2개 가운데 1개씩만 나란히 돈다 — 일반 회원 계정을 1개 더 만들어/);
    expect(찍힌).toMatch(/디바이스 한 대로 실행한다\(계정 모자람\)/);
    expect(readFileSync(join(결과폴더, 'phone-plan-notes.txt'), 'utf8')).toBe('한대\t계정 모자람\n');
    expect(팜.불림.some((c) => c.startsWith('POST') && !c.endsWith('/extend'))).toBe(false);
  });

  it('멀티 디바이스 케이스는 같이 도는 케이스가 끝난 뒤 빈 디바이스를 더 잡아 두 대로 돌고 둘째는 PLATFORM_DEVICE_UDID2 로 넘긴다', async () => {
    const 두대 = 케이스('G-FN-004', ", devices: 2, params: z.object({ id2: z.string().meta({ secret: true, account: '일반 회원 2' }) })");
    const { 트리, 결과폴더, env } = 트리만들기({ 'G-FN-001.spec.ts': 케이스('G-FN-001'), 'G-FN-004.spec.ts': 두대 });
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 팜 = 팜만들기(['RF9R408GKRR']);
    const 계정들 = JSON.stringify([
      { baseUrl: 'http://qa.g.test', role: '일반 회원', loginId: 'qa_user1', loginPassword: 'pw-123456' },
      { baseUrl: 'http://qa.g.test', role: '일반 회원 2', loginId: 'qa_par2', loginPassword: 'pw-654321' },
    ]);

    expect(await 폰실행('앱', 'g', 트리, { ...env, PLATFORM_ACCOUNTS: 계정들 }, 팜.부르기)).toBe(3);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n')).toEqual(['R3CR10TCVCD - qa_user1 g/G-FN-001.spec.ts']);

    expect(await 폰실행('앱', 'g', 트리, { ...env, PLATFORM_ACCOUNTS: 계정들 }, 팜.부르기)).toBe(0);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n').at(-1)).toBe('R3CR10TCVCD RF9R408GKRR qa_user1 g/G-FN-004.spec.ts');
    expect(팜.불림).toContain('POST /api/devices/acquire');
    expect(팜.잡힘.size).toBe(0);
    expect(existsSync(join(결과폴더, 'gate3-app-2~R3CR10TCVCD+RF9R408GKRR~1.json'))).toBe(true);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-004.spec.ts'], '앱')).toEqual([]);
  });

  it('멀티 디바이스 케이스도 앞 기록 뒤에 수정한 파일을 이번에 처음 실행하는 파일보다 먼저 실행한다', async () => {
    const 두대 = (tcId: string) => 케이스(tcId, ", devices: 2, params: z.object({ id2: z.string().meta({ secret: true, account: '일반 회원 2' }) })");
    const { 트리, 결과폴더, env } = 트리만들기({ 'G-FN-005.spec.ts': 두대('G-FN-005') });
    writeFileSync(join(트리, 'tests', 'g', 'device-plan.json'), JSON.stringify({ data: [{ name: 'X', note: '' }, { name: 'Y', note: '' }], units: [{ ...줄('G-FN-004'), writes: ['X'] }, { ...줄('G-FN-005'), writes: ['Y'] }] }));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 팜 = 팜만들기(['RF9R408GKRR']);
    const 계정들 = JSON.stringify([
      { baseUrl: 'http://qa.g.test', role: '일반 회원', loginId: 'qa_user1', loginPassword: 'pw-123456' },
      { baseUrl: 'http://qa.g.test', role: '일반 회원 2', loginId: 'qa_par2', loginPassword: 'pw-654321' },
    ]);
    const 실행들 = () => readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n');

    await 폰실행('앱', 'g', 트리, { ...env, PLATFORM_ACCOUNTS: 계정들 }, 팜.부르기);
    expect(실행들().map((l) => l.split(' ').at(-1))).toEqual(['g/G-FN-005.spec.ts']);
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-005.spec.ts'), 두대('G-FN-005').replace("'Start'", "'Begin'"));
    writeFileSync(join(트리, 'tests', 'g', 'G-FN-004.spec.ts'), 두대('G-FN-004'));
    const 앞 = 실행들().length;
    await 폰실행('앱', 'g', 트리, { ...env, PLATFORM_ACCOUNTS: 계정들 }, 팜.부르기);
    expect(실행들().slice(앞).map((l) => l.split(' ').at(-1))).toEqual(['g/G-FN-005.spec.ts', 'g/G-FN-004.spec.ts']);
  });

  it('둘째 계정이 그 앱 줄에 없는 멀티 디바이스 케이스는 안 돌리고 남은 것으로도 안 세며 결과 요약에 남긴다', async () => {
    const 두대 = 케이스('G-FN-004', ", devices: 2, params: z.object({ id2: z.string().meta({ secret: true, account: '일반 회원 2' }) })");
    const { 트리, 결과폴더, env } = 트리만들기({ 'G-FN-001.spec.ts': 케이스('G-FN-001'), 'G-FN-004.spec.ts': 두대 });
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 팜 = 팜만들기(['RF9R408GKRR']);

    expect(await 폰실행('앱', 'g', 트리, { ...env, PLATFORM_ACCOUNTS: JSON.stringify([{ baseUrl: 'http://qa.g.test', role: '일반 회원', loginId: 'qa_user1', loginPassword: 'pw-123456' }]) }, 팜.부르기)).toBe(0);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n')).toEqual(['R3CR10TCVCD - qa_user1 g/G-FN-001.spec.ts']);
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-001.spec.ts', 'tests/g/G-FN-004.spec.ts'], '앱')).toEqual([
      '**⚠️ 폰에서 돌려 보지 않은 앱 케이스 1개 / 이번에 닿은 2개** — 정식 실행에서 처음 돈다 · g/G-FN-004.spec.ts',
      '⚠️ 두 대로 돌려 보지 않은 멀티 디바이스 케이스 1개 — 디바이스 두 대를 못 잡았거나 둘째 계정이 그 앱 줄에 없다 · g/G-FN-004.spec.ts',
    ]);
  });

  it('두 대로 돌린 멀티 디바이스 케이스가 결과를 못 내면 같은 쌍으로 곧바로 다시 부르게 하지 않고 덤 디바이스를 끈다', async () => {
    const 두대 = 케이스('G-FN-004', ", devices: 2, params: z.object({ id2: z.string().meta({ secret: true, account: '일반 회원 2' }) })");
    const { 트리, 결과폴더, env } = 트리만들기({ 'G-FN-004.spec.ts': 두대 });
    writeFileSync(join(결과폴더, '둘째안붙음'), '');
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 팜 = 팜만들기(['RF9R408GKRR']);
    const 계정들 = JSON.stringify([
      { baseUrl: 'http://qa.g.test', role: '일반 회원', loginId: 'qa_user1', loginPassword: 'pw-123456' },
      { baseUrl: 'http://qa.g.test', role: '일반 회원 2', loginId: 'qa_par2', loginPassword: 'pw-654321' },
    ]);

    expect(await 폰실행('앱', 'g', 트리, { ...env, PLATFORM_ACCOUNTS: 계정들 }, 팜.부르기)).toBe(0);
    expect(readFileSync(join(결과폴더, 'phone-split-off.txt'), 'utf8')).toBe('RF9R408GKRR -\n');
    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/G-FN-004.spec.ts'], '앱').at(-1)).toMatch(/^⚠️ 두 대로 돌려 보지 않은 멀티 디바이스 케이스 1개/);
  });
});

describe('나누기사건줄 — 뒤 부름에서 풀린 사건은 남기지 않는다', () => {
  it('최종 확인 줄은 지금도 같은 디바이스인 파일만, 멀티 디바이스 줄은 지금도 안 돈 파일만 싣는다', () => {
    const 결과폴더 = mkdtempSync(join(tmpdir(), 'run3-plan-사건-'));
    자리들.push(결과폴더);
    사건적기(결과폴더, '끝같은폰', ['a', 'b']);
    사건적기(결과폴더, '멀티못함', ['m1', 'm2']);
    expect(나누기사건줄(결과폴더, '앱', new Set(['m2']), 5, (f) => f === 'b')).toEqual([
      '⚠️ 두 대로 돌려 보지 않은 멀티 디바이스 케이스 1개 — 디바이스 두 대를 못 잡았거나 둘째 계정이 그 앱 줄에 없다 · m2',
      '⚠️ 최종 확인을 첫 바퀴와 같은 디바이스에서 실행한 앱 케이스 1개 / 5개 — 다른 디바이스가 없어 화면 차이를 확인하지 못했다 · b',
    ]);
  });

  it('주 디바이스를 서브로 전환한 실행은 맨 위에 전환 줄을 싣는다 (작성 §3.6 "주 디바이스와 서브 디바이스" 4)', () => {
    const 결과폴더 = mkdtempSync(join(tmpdir(), 'run3-plan-사건-'));
    자리들.push(결과폴더);
    사건적기(결과폴더, '주전환', ['R3CR → RF9R']);
    expect(나누기사건줄(결과폴더, '게임', new Set(), 1, () => false)).toEqual(['⚠️ 주 디바이스를 전환해 작성했다 — 맨 처음 선택한 디바이스가 10분 동안 바쁘거나 끊겼다 · R3CR → RF9R']);
  });

  it('한 대로 실행한 이유는 실행할 파일이 하나인 부름을 빼고 이유마다 한 번 싣는다 (AHI-F1-07)', () => {
    const 결과폴더 = mkdtempSync(join(tmpdir(), 'run3-plan-사건-'));
    자리들.push(결과폴더);
    사건적기(결과폴더, '한대', [한대이유(1, 1, 1, 1)]);
    expect(나누기사건줄(결과폴더, '앱', new Set(), 3, () => false)).toEqual([]);
    for (const [파일, 묶음, 덩어리, 폰] of [[3, 2, 1, 2], [3, 2, 1, 2], [4, 3, 2, 1]] as const) 사건적기(결과폴더, '한대', [한대이유(파일, 묶음, 덩어리, 폰)]);
    expect(나누기사건줄(결과폴더, '앱', new Set(), 3, () => false)).toEqual(['⚠️ 디바이스 한 대로만 실행한 부름이 있다 · 계정 모자람 · 다른 디바이스를 할당하지 못함(다른 작성이나 실행이 사용 중이거나 끊김)']);
  });
});

describe('같이붙이기 — Fail 줄에 그 Fail 시각에 다른 디바이스에서 실행하던 파일 (작성 §3.6 "검증" 2)', () => {
  const 판 = (덧: Partial<돌린판> = {}): 돌린판 => ({ 기록: 'a.json', 시작: 100, 느림: false, 끝: false, 상태들: ['unexpected'], 시간들: [300], 오류: 'x', ...덧 });
  const 줄 = (tcId: string | null, 오류: string | null) => ({ 파일: 'g/A.spec.ts', tcId, 수정: 0, 오류, 기록: 'a.json' });
  const 실행들 = [
    { 폰: 'P1', 파일들: ['g/A.spec.ts'], 시작: 90, 끝: 410 },
    { 폰: 'P2', 파일들: ['g/B.spec.ts'], 시작: 50, 끝: 150 },
    { 폰: 'P2', 파일들: ['g/C.spec.ts'], 시작: 150, 끝: 260 },
    { 폰: 'P3', 파일들: ['g/D.spec.ts'], 시작: 390 },
  ];

  it('빨간 케이스 구간 → 첫 빨간 회차 → 실행 전체 순서로 시각을 정하고, 아직 실행 중인 다른 디바이스도 넣는다', () => {
    const 판들 = new Map([['g/A.spec.ts', [판({ 케이스들: [{ tcId: 'A-1', 상태: '빨강', 오류: 'x', 구간: [100, 140] }], 빨간구간: [200, 250] })]]]);
    expect(같이붙이기([줄('A-1', 'x'), 줄('A-2', 'x'), 줄('A-3', null)], 판들, 'P1', 실행들).map((x) => x.같이)).toEqual([['g/B.spec.ts'], ['g/C.spec.ts'], undefined]);
    expect(같이붙이기([줄(null, 'x')], new Map([['g/A.spec.ts', [판()]]]), 'P1', 실행들)[0]!.같이).toEqual(['g/B.spec.ts', 'g/C.spec.ts', 'g/D.spec.ts']);
    expect(같이붙이기([줄('A-1', 'x')], new Map(), 'P1', 실행들)).toEqual([줄('A-1', 'x')]);
  });

  it('완료된 실행은 프로세스를 띄운 때가 아니라 케이스가 실제로 실행된 구간으로 줄여, 준비 중이던 디바이스를 같이 실행했다고 적지 않는다', () => {
    const 실행 = { 폰: 'P2', 파일들: ['g/B.spec.ts'], 시작: 0, 끝: 900 };
    실제구간으로(실행, []);
    expect([실행.시작, 실행.끝]).toEqual([0, 900]);
    실제구간으로(실행, [판({ 시작: 300, 시간들: [100, 50] }), 판({ 시작: 120, 시간들: [30] })]);
    expect([실행.시작, 실행.끝]).toEqual([120, 450]);
    expect(같이붙이기([줄(null, 'x')], new Map([['g/A.spec.ts', [판({ 시간들: [10] })]]]), 'P1', [실행])[0]!.같이).toBeUndefined();
  });
});

describe('한대이유 — 디바이스를 여러 대 쓸 수 있는데 한 대로 실행한 이유 (작성 §3.6 "묶기 · 배정 규칙" 6)', () => {
  it('덩어리가 하나면 파일 · 묶음 · 계정 순서로, 둘 이상이면 할당한 디바이스 수로 가른다', () => {
    expect(한대이유(1, 1, 1, 2)).toBe('실행할 파일 하나');
    expect(한대이유(3, 1, 1, 2)).toBe('실행할 파일이 모두 한 묶음');
    expect(한대이유(3, 2, 1, 2)).toBe('계정 모자람');
    expect(한대이유(3, 2, 2, 1)).toMatch(/^다른 디바이스를 할당하지 못함/);
    expect(한대이유(3, 2, 2, 2)).toMatch(/^앞 실행 디바이스를 피해 한 대에 담음/);
  });
});

describe('혼자다시보기 — 같이 돌다 빨간 케이스', () => {
  const 판 = (기록: string, 빨강: boolean, 구간: [number, number]) => ({ 기록, 시작: 구간[0], 느림: false, 끝: false, 상태들: [빨강 ? 'unexpected' : 'expected'], 시간들: [1], 오류: null, 구간들: [구간], ...(빨강 ? { 빨간구간: 구간 } : {}) });
  const 배치 = [
    { 폰: 'A1', 계정: 1, 기록: 'a1.json', 파일: 'f1', 시작: '', 처음: true },
    { 폰: 'A1', 계정: 1, 기록: 'a2.json', 파일: 'f2', 시작: '', 처음: false },
    { 폰: 'B1', 계정: 1, 기록: 'b.json', 파일: 'f3', 시작: '', 처음: true },
  ];

  it('그 시각 다른 디바이스에서 실행된 줄이 있으면 계획 줄 번호를 못 읽어도 순서 확인 판으로 돌지 않는다 — 혼자 통과는 지금처럼 초록이고 계획은 그대로다', async () => {
    const 결과폴더 = mkdtempSync(join(tmpdir(), 'run3-plan-혼자-'));
    자리들.push(결과폴더);
    const 판들 = new Map([['f1', [판('a1.json', false, [0, 10])]], ['f2', [판('a2.json', true, [10, 20])]], ['f3', [판('b.json', false, [5, 15])]]]);
    const 불림: boolean[] = [];
    const r = await 혼자다시보기({
      배치, 판들: () => new Map([...판들, ['f2', [...판들.get('f2')!, 판('solo.json', false, [30, 40])]]]),
      돌리기: async (_줄, _파일, 순서) => {
        불림.push(순서);
        return 'solo.json';
      },
      줄번호읽기: () => null, 계획: null, 계획자리: 결과폴더, 요청: undefined, 결과폴더,
    });
    expect(불림).toEqual([false]);
    expect(r).toEqual({ 계획: null, 틀린: [], 순서: [] });
  });

  it('겹친 줄이 없으면 그 묶음에서 맨 먼저 실행한 파일은 다시 실행하지 않고, 같은 디바이스에서 앞에 실행한 파일이 있으면 순서 확인 기록으로 실행한다', async () => {
    const 결과폴더 = mkdtempSync(join(tmpdir(), 'run3-plan-혼자-'));
    자리들.push(결과폴더);
    const 판들 = new Map([['f1', [판('a1.json', true, [0, 10])]], ['f2', [판('a2.json', true, [10, 20])]], ['f3', [판('b.json', false, [50, 60])]]]);
    const 불림: [string, boolean][] = [];
    const r = await 혼자다시보기({
      배치, 판들: () => new Map([...판들, ['f2', [...판들.get('f2')!, 판('solo.json', false, [70, 80])]]]),
      돌리기: async (_줄, 파일, 순서) => {
        불림.push([파일, 순서]);
        return 'solo.json';
      },
      줄번호읽기: () => null, 계획: null, 계획자리: 결과폴더, 요청: undefined, 결과폴더,
    });
    expect(불림).toEqual([['f2', true]]);
    expect(r).toEqual({ 계획: null, 틀린: [], 순서: ['f2'] });
  });

  it('도중 실행에서 그 시각 다른 디바이스에서 실행한 줄이 있으면 이유와 상관없이 혼자 다시 실행한다. 데이터가 섞여 난 Fail 은 값이 다름으로 나온다. 그런 줄이 없는 순서 확인은 다시 볼 이유일 때만 실행하고, 프로시저는 Fail 한 케이스 가운데 하나라도 다시 볼 이유면 실행한다. 다시 볼 함수가 없으면(최종 확인) 이유와 상관없이 실행한다', async () => {
    const 결과폴더 = mkdtempSync(join(tmpdir(), 'run3-plan-혼자-'));
    자리들.push(결과폴더);
    const 값다름 = { ...판('a2.json', true, [10, 20]), 오류: '값 다름' };
    const 판들 = new Map<string, 돌린판[]>([['f1', [판('a1.json', false, [0, 10])]], ['f2', [값다름]], ['f3', [판('b.json', false, [5, 15])]]]);
    const 불림: string[] = [];
    const 재료 = { 배치, 판들: () => 판들, 돌리기: async (_줄: unknown, 파일: string) => (불림.push(파일), 'solo.json'), 줄번호읽기: () => null, 계획: null, 계획자리: 결과폴더, 요청: undefined, 결과폴더 };
    const 다시볼 = (f: Pick<돌린판, '오류' | '재료'>) => f.오류 !== '값 다름';
    await 혼자다시보기({ ...재료, 다시볼 });
    expect(불림).toEqual(['f2']);
    판들.set('f3', [판('b.json', false, [50, 60])]);
    await 혼자다시보기({ ...재료, 다시볼 });
    expect(불림).toEqual(['f2']);
    await 혼자다시보기(재료);
    expect(불림).toEqual(['f2', 'f2']);
    판들.set('f2', [{ ...값다름, 오류: null, 케이스들: [{ tcId: 'A', 상태: '빨강', 오류: '값 다름' }, { tcId: 'B', 상태: '빨강', 오류: '요소를 못 찾았다' }] }]);
    await 혼자다시보기({ ...재료, 다시볼 });
    expect(불림).toEqual(['f2', 'f2', 'f2']);
    판들.set('f2', [{ ...값다름, 오류: '요소를 못 찾았다', 케이스들: [{ tcId: 'A', 상태: '빨강', 오류: '값 다름' }, { tcId: 'B', 상태: '막힘', 막은: 'A', 오류: null }] }]);
    await 혼자다시보기({ ...재료, 다시볼 });
    expect(불림).toEqual(['f2', 'f2', 'f2']);
  });

  it('도중 실행에서 Fail 이 모두 연결이 끊긴 것이면 그 시각 다른 디바이스에서 실행한 줄이 있어도 혼자 다시 실행하지 않는다. 서버 · 디바이스 문제라 혼자 실행해도 알 것이 없다', async () => {
    const 결과폴더 = mkdtempSync(join(tmpdir(), 'run3-plan-혼자-'));
    자리들.push(결과폴더);
    const 끊김 = { ...판('a2.json', true, [10, 20]), 오류: 'socket hang up' };
    const 판들 = new Map<string, 돌린판[]>([['f1', [판('a1.json', false, [0, 10])]], ['f2', [끊김]], ['f3', [판('b.json', false, [5, 15])]]]);
    const 불림: string[] = [];
    const 재료 = { 배치, 판들: () => 판들, 돌리기: async (_줄: unknown, 파일: string) => (불림.push(파일), 'solo.json'), 줄번호읽기: () => null, 계획: null, 계획자리: 결과폴더, 요청: undefined, 결과폴더 };
    const 연결 = (f: Pick<돌린판, '오류' | '재료'>) => f.오류 === 'socket hang up';
    await 혼자다시보기({ ...재료, 다시볼: () => true, 연결 });
    expect(불림).toEqual([]);
    판들.set('f3', [판('b.json', false, [50, 60])]);
    await 혼자다시보기({ ...재료, 다시볼: () => true, 연결 });
    expect(불림).toEqual([]);
    판들.set('f2', [{ ...끊김, 오류: null, 케이스들: [{ tcId: 'A', 상태: '빨강', 오류: 'socket hang up' }, { tcId: 'B', 상태: '빨강', 오류: '요소를 못 찾았다' }] }]);
    await 혼자다시보기({ ...재료, 다시볼: () => true, 연결 });
    expect(불림).toEqual(['f2']);
  });
});

describe('Fail기록말', () => {
  const 판 = (기록: string, 시작: number, 상태들: unknown[], 케이스들?: 돌린판['케이스들']): 돌린판 => ({ 기록, 시작, 느림: false, 끝: false, 상태들, 시간들: [], 오류: null, ...(케이스들 && { 케이스들 }) });

  it('이번 부름의 가장 늦은 기록이 빨간 파일마다 그 출력 폴더를 한 번씩 적고, 뒤에 초록이 된 파일은 뺀다', () => {
    const 판들 = new Map<string, 돌린판[]>([
      ['g/a.spec.ts', [판('gate3-game-1~p1~1.json', 50, ['unexpected']), 판('gate3-game-2~p1~1.json', 200, ['unexpected']), 판('gate3-game-3~p1~1.json', 300, ['expected'])]],
      ['g/b.spec.ts', [판('gate3-game-2~p1~1.json', 200, ['expected'], [{ tcId: 'T-1', 상태: '빨강', 오류: 'x' }])]],
      ['g/c.spec.ts', [판('gate3-game-2~p1~1.json', 200, ['expected'])]],
    ]);
    const 말 = Fail기록말(판들, ['g/a.spec.ts', 'g/b.spec.ts', 'g/c.spec.ts'], 100, '/w/artifacts');
    expect(말).toBe([
      'Fail 기록 1곳. 수정하기 전에 먼저 본다. 케이스 회차 폴더마다 단계 사진(<절차 번호>.png)이 있고, 화면 글은 앱이면 Fail 한 순간의 app-screen-<tcId>.xml, 게임이면 그 케이스가 끝난 때의 game-tree-<tcId>.txt, 웹이면 처음 Fail 한 단계의 web-screen.txt 다(프로시저가 아니면 app-screen.xml · game-tree.txt). web-screen.txt 는 길어서 통째로 읽지 말고 기대 문구 · 제목 · 알림을 검색한다. 게임이면 game-errors.txt 도 있다. API 는 단계 사진이 없어 Fail 줄 밑의 요청 · 응답 줄을 본다. 스낵바 · 아이콘 · 비활성 버튼은 화면 글에 없을 수 있으니 사진도 같이 본다',
      '- /w/artifacts/playwright/gate3-game-2~p1~1',
    ].join('\n'));
  });

  it('이번 부름에 빨강이 없으면 null 이다', () => {
    const 판들 = new Map([['g/a.spec.ts', [판('gate3-game-1~p1~1.json', 50, ['unexpected'])]]]);
    expect(Fail기록말(판들, ['g/a.spec.ts'], 100, '/w/artifacts')).toBeNull();
  });
});
