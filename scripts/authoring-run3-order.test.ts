// 폰 돌려 보기의 판정 · 회차 — 같은 묶음 앞 케이스 탓 Fail · 가운데부터 돈 판과 처음부터 돈 판 비교 · 한 부름 한 회차 (도메인/작성 §3.6 "★ 멀티 디바이스" "검증" 2 · 3, AFX-F4-01 R2 · R3 · R6)
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 프로시저글, 정상본문 } from '../apps/admin/src/catalog/procedure-fixture.js';
import { 내용때그대로 } from './authoring-file-times.js';
import { 폰끝검사, 폰실행 } from './authoring-run3-game.js';
import { 돌려보기읽기 } from './authoring-trials.js';

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

const 케이스 = (tcId: string) => `defineCase({ tcId: '${tcId}', platforms: ['android'] }, async ({ app }) => { await app.tap('Start'); });`;

/**
 * 가짜 Playwright — `판정(파일, { 폰, 앞파일들, 시작 })` 이 'pass' · 'fail' 이나 프로시저면 케이스 판정 배열을 준다.
 * 앞파일들은 같은 부름에서 그 디바이스로 앞서 돈 파일이다(앞 케이스가 남긴 상태는 Playwright 를 다시 띄워도 디바이스 · 서버에 남는다). 순서 확인 판은 혼자 돈다.
 * 회차 구간은 그 디바이스에서 앞서 돈 파일이 끝난 때부터 파일마다 `길이(파일)` 만큼 차례로 더한다. 부름마다 runs.txt 에 이름 · 폰 · 시작 케이스 · 파일을 남긴다
 */
const pw = `import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
const { 판정, 길이 } = await import(process.env.FAKE_BEHAVIOR);
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
const 폰 = process.env.PLATFORM_DEVICE_UDID;
const 시작 = process.env.PLATFORM_START_CASE ?? '';
const 이름 = process.env.PLAYWRIGHT_JSON_OUTPUT_FILE.split('/').pop().replace(/\\.json$/, '');
appendFileSync(process.env.AUTHORING_GATE3_DIR + '/runs.txt', [이름, 폰, 시작 || '-', 파일들.join(',')].join(' ') + '\\n');
const 순서확인 = 이름.split('~')[0].endsWith('_순서');
const 자리 = process.env.AUTHORING_GATE3_DIR + '/fake-' + 이름.split('~')[0].replace(/(?:\\.\\d+)?(?:_\\d+)?(?:_순서)?(?:_먼저)?$/, '') + '~' + 폰 + '.txt';
const 앞 = existsSync(자리) ? JSON.parse(readFileSync(자리, 'utf8')) : { 파일들: [], 끝: 0 };
const 처음 = new Date().toISOString();
let t = Math.max(Date.now(), 앞.끝);
const 첨부 = (r) => ({ name: 'platform-case', contentType: 'application/json', body: Buffer.from(JSON.stringify(r)).toString('base64') });
const suites = 파일들.map((file, i) => {
  const r = 판정(file, { 폰, 앞파일들: [...(순서확인 ? [] : 앞.파일들), ...파일들.slice(0, i)], 시작 });
  const d = 길이?.(file) ?? 1000;
  const startTime = new Date(t).toISOString();
  t += d;
  const 틀림 = Array.isArray(r) ? r.find((k) => k.status === 'FAIL') : r === 'fail' ? { error: { message: '검증 실패: 맞다' } } : undefined;
  return { file, specs: [{ tests: [{ projectName: 'android', status: 틀림 ? 'unexpected' : 'expected', results: [{ duration: d, startTime, ...(Array.isArray(r) ? { attachments: r.map(첨부) } : {}), ...(틀림 ? { error: { message: 틀림.error.message } } : {}) }] }] }] };
});
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: 처음 }, suites }));
if (!순서확인) writeFileSync(자리, JSON.stringify({ 파일들: [...앞.파일들, ...파일들], 끝: t }));
`;

/** 프로시저 판정 손 — 가짜 Playwright 의 판정 모듈 앞에 붙인다 */
const 손 = `const 초 = (t) => ({ tcId: t, status: 'PASS', steps: [] });
const 빨 = (t, 말) => ({ tcId: t, status: 'FAIL', error: { message: '검증 실패: ' + 말 }, steps: [] });
const 건 = (t) => ({ tcId: t, status: 'NA', error: { message: 'SKIPPED' }, steps: [] });
const 깸 = (t, 말) => ({ tcId: t, status: 'FAIL', error: { message: 'Error: ' + 말 }, steps: [{ assertions: [] }] });
`;

/** 작업 트리 · 가짜 팜(A1 은 AI 가 잡은 폰, B1 은 빈 폰 — 고른 디바이스 둘) */
function 판짜기(파일들: Record<string, string>, 판정모듈: string, 계획?: object, 덧env: Record<string, string> = {}) {
  const 트리 = mkdtempSync(join(tmpdir(), 'run3-order-'));
  자리들.push(트리);
  mkdirSync(join(트리, 'tests', 'g'), { recursive: true });
  for (const [f, 글] of Object.entries(파일들)) writeFileSync(join(트리, 'tests', 'g', f), 글);
  if (계획 !== undefined) writeFileSync(join(트리, 'tests', 'g', 'device-plan.json'), JSON.stringify(계획));
  const 결과폴더 = join(트리, 'gate3');
  mkdirSync(결과폴더);
  const 가짜 = join(트리, 'bin');
  mkdirSync(가짜);
  writeFileSync(join(가짜, 'pw.mjs'), pw);
  writeFileSync(join(가짜, 'behavior.mjs'), 손 + 판정모듈);
  writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
  mkdirSync(join(트리, '.appium-cli'));
  writeFileSync(join(트리, '.appium-cli', 'held'), 'A1\n');
  writeFileSync(join(트리, 'base.z'), '');
  const 잡힘 = new Set<string>();
  const 부르기 = (async (주소: string, 설정?: RequestInit) => {
    const 방법 = 설정?.method ?? 'GET';
    const 폰 = /devices\/([^/]+)\/hold$/.exec(주소)?.[1];
    if (폰 !== undefined && 방법 === 'POST') {
      잡힘.add(폰);
      return new Response(JSON.stringify({ value: { held: { serial: 폰 } } }), { status: 200 });
    }
    if (폰 !== undefined && 방법 === 'DELETE') {
      잡힘.delete(폰);
      return new Response('{}', { status: 200 });
    }
    if (주소.endsWith('/extend')) return new Response('{}', { status: 409 });
    const 목록 = [{ serial: 'A1', state: 'OCCUPIED' }, { serial: 'B1', state: 잡힘.has('B1') ? 'OCCUPIED' : 'IDLE' }];
    return new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? 목록.filter((p) => p.state === 'IDLE') : 목록 } }), { status: 200 });
  }) as unknown as typeof fetch;
  const env = {
    PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: join(트리, 'base.z'), AUTHORING_DEVICES: 'A1,B1',
    PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test', PLATFORM_ACCOUNTS: '[]', FAKE_BEHAVIOR: join(가짜, 'behavior.mjs'), ...덧env,
  };
  const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  return {
    트리, 결과폴더,
    부르기: (지정: string[] = [], 고장 = false) => (고장 ? 내용때그대로(결과폴더, () => 폰실행('앱', 'g', 트리, env, 부르기, 지정, true)) : 폰실행('앱', 'g', 트리, env, 부르기, 지정)),
    판들: () => readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n'),
    출력: () => 말.mock.calls.map((c) => String(c[0])).join('\n'),
    고치기: async (f: string) => {
      await new Promise((r) => setTimeout(r, 30));
      appendFileSync(join(트리, 'tests', 'g', f), `\n// 고침 ${String(Date.now())}\n`);
    },
  };
}

const 줄 = (id: string, reads: string[], writes: string[]) => ({ id, reads, writes, seed: false });

describe('폰실행 — 같은 묶음 앞 케이스 탓 빨강 (검증 2)', () => {
  it('같은 디바이스에서 혼자는 초록이어도 그 시각 다른 디바이스에서 겹쳐 돈 줄이 없으면 보통 빨강으로 남고 한 회차로 센다', async () => {
    const t = 판짜기(
      { 'G-001.spec.ts': 케이스('G-001'), 'G-002.spec.ts': 케이스('G-002'), 'G-003.spec.ts': 케이스('G-003') },
      `export const 판정 = (f, x) => f === 'g/G-002.spec.ts' && x.앞파일들.includes('g/G-001.spec.ts') ? 'fail' : 'pass';
export const 길이 = (f) => (f === 'g/G-003.spec.ts' ? 300 : 1000);`,
      { data: [{ name: 'X', note: '' }, { name: 'Y', note: '' }], units: [줄('G-001', [], ['X']), 줄('G-002', ['X'], []), 줄('G-003', [], ['Y'])] },
    );

    expect(await t.부르기()).toBe(1);
    expect(t.판들().sort()).toEqual(['gate3-app-1.1~A1~1 A1 - g/G-002.spec.ts', 'gate3-app-1.2_순서~A1~1 A1 - g/G-002.spec.ts', 'gate3-app-1~A1~1 A1 - g/G-001.spec.ts', 'gate3-app-1~B1~1 B1 - g/G-003.spec.ts']);
    expect(t.출력()).toMatch(/같은 묶음 앞 케이스 탓 1건/);
    expect(폰끝검사(t.결과폴더, t.트리, 'g', ['tests/g/G-001.spec.ts', 'tests/g/G-002.spec.ts', 'tests/g/G-003.spec.ts'], '앱')).toEqual(['⚠️ 폰에서 Fail 한 앱 케이스 1개 — g/G-002.spec.ts']);
    const 셈 = 돌려보기읽기(t.결과폴더);
    expect('rounds' in 셈 && 셈.rounds).toBe(1);
    expect('cases' in 셈 && 셈.cases['G-002']).toMatchObject({ fail: 1, mismatch: 1, last: 'mismatch' });
    const 빨강줄 = readFileSync(join(t.결과폴더, 'gate3-app-빨강.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { 파일: string; 오류: string | null });
    expect(빨강줄.filter((x) => x.파일 === 'g/G-002.spec.ts').map((x) => x.오류)).toEqual(['검증 실패: 맞다']);
  });

  it('부름 한 번에 묶음 셋이 디바이스 둘에 나뉘어도 한 회차다', async () => {
    const t = 판짜기(
      { 'G-001.spec.ts': 케이스('G-001'), 'G-002.spec.ts': 케이스('G-002'), 'G-003.spec.ts': 케이스('G-003') },
      `export const 판정 = () => 'pass';`,
      { data: [{ name: 'X', note: '' }, { name: 'Y', note: '' }, { name: 'Z', note: '' }], units: [줄('G-001', [], ['X']), 줄('G-002', [], ['Y']), 줄('G-003', [], ['Z'])] },
    );

    expect(await t.부르기()).toBe(0);
    expect(t.판들().map((l) => l.split(' ')[0]).sort()).toEqual(['gate3-app-1.1~A1~1', 'gate3-app-1~A1~1', 'gate3-app-1~B1~1']);
    const 셈 = 돌려보기읽기(t.결과폴더);
    expect('rounds' in 셈 && 셈.rounds).toBe(1);
  });
});

describe('폰실행 — 방금 수정한 프로시저부터 실행한다 (작성-프로시저.md "돌려 보기")', () => {
  it('같은 디바이스에서 앞 기록 뒤에 수정한 파일을 이번에 처음 실행하는 파일보다 먼저 실행한다', async () => {
    const t = 판짜기(
      { 'G-001.spec.ts': 케이스('G-001'), 'G-003.spec.ts': 케이스('G-003') },
      `import { readFileSync } from 'node:fs';
export const 판정 = (f) => f === 'g/G-003.spec.ts' && !readFileSync('tests/' + f, 'utf8').includes('고침') ? 'fail' : 'pass';`,
      { data: [{ name: 'X', note: '' }, { name: 'Y', note: '' }, { name: 'Z', note: '' }], units: [줄('G-001', [], ['X']), 줄('G-002', [], ['Y']), 줄('G-003', [], ['Z'])] },
      { AUTHORING_DEVICES: 'A1' },
    );

    expect(await t.부르기()).toBe(1);
    const 앞 = t.판들().length;
    await t.고치기('G-003.spec.ts');
    writeFileSync(join(t.트리, 'tests', 'g', 'G-002.spec.ts'), 케이스('G-002'));
    await t.부르기();
    expect(t.판들().slice(앞).map((l) => l.split(' ').at(-1))).toEqual(['g/G-003.spec.ts', 'g/G-002.spec.ts']);
  });
});

describe('폰실행 — 이전 내용으로 복원한 프로시저는 그 내용일 때 실행한 기록으로 판정한다 (작성 하네스 개선 8번)', () => {
  it('Pass 하던 내용으로 복원하면 도중 차수에서 다시 실행하지 않고, 그 내용으로 실행한 디바이스를 비켜 최종 확인에서 실행한다', async () => {
    const 글 = 프로시저글(정상본문);
    const t = 판짜기(
      { 'XQ-TP-001.spec.ts': 글 },
      `import { readFileSync } from 'node:fs';
export const 판정 = (f) => [초('XQ-FN-101'), readFileSync('tests/' + f, 'utf8').includes('고장') ? 빨('XQ-FN-102', '글자 수 초과 안내가 보인다') : 초('XQ-FN-102'), 초('XQ-FN-103')];`,
    );
    const 쓰기 = async (내용: string) => {
      await new Promise((r) => setTimeout(r, 30));
      writeFileSync(join(t.트리, 'tests', 'g', 'XQ-TP-001.spec.ts'), 내용);
    };

    expect(await t.부르기()).toBe(3);
    const 첫폰 = t.판들()[0]!.split(' ')[1];
    await 쓰기(`${글}\n// 고장\n`);
    expect(await t.부르기()).toBe(1);
    await 쓰기(글);
    const 앞 = t.판들().length;
    expect(await t.부르기()).toBe(0);
    const 이번 = t.판들().slice(앞);
    expect(이번.map((l) => l.split('~')[0])).toEqual(['gate3-app-끝-1']);
    expect(이번[0]!.split(' ')[1]).not.toBe(첫폰);
    expect(t.출력()).toMatch(/이전 내용으로 복원한 앱 파일 1개는 그 내용일 때 실행한 기록으로 판정한다/);
    expect(폰끝검사(t.결과폴더, t.트리, 'g', ['tests/g/XQ-TP-001.spec.ts'], '앱')).toEqual([]);
  });
});

describe('폰실행 — 가운데부터 돈 판과 처음부터 돈 판은 디바이스끼리 비교하지 않는다 (검증 3)', () => {
  it('최종 확인에서 바꾼 디바이스가 빨가면 첫 디바이스에서 처음부터 한 번 더 돈다 — 거기서도 빨가면 폰 차이가 아니라 보통 빨강이다', async () => {
    const t = 판짜기(
      { 'XQ-TP-001.spec.ts': 프로시저글(정상본문) },
      `export const 판정 = (f, x) => {
  const 처음부터 = x.시작 === '' || x.시작 === 'XQ-FN-101';
  return [x.시작 === 'XQ-FN-102' ? 건('XQ-FN-101') : 초('XQ-FN-101'), 처음부터 ? 빨('XQ-FN-102', '글자 수 초과 안내가 보인다') : 초('XQ-FN-102'), 초('XQ-FN-103')];
};`,
    );

    expect(await t.부르기()).toBe(1);
    await t.고치기('XQ-TP-001.spec.ts');
    expect(await t.부르기()).toBe(3);
    expect(await t.부르기()).toBe(3);
    expect(t.출력()).not.toMatch(/폰 차이/);
    expect(await t.부르기()).toBe(1);
    expect(t.판들().slice(1).map((l) => l.split(' ').slice(1, 3).join(' '))).toEqual(['A1 XQ-FN-102', 'B1 -', 'A1 -']);
    const 끝줄 = 폰끝검사(t.결과폴더, t.트리, 'g', ['tests/g/XQ-TP-001.spec.ts'], '앱');
    expect(끝줄).toContain('⚠️ 폰에서 Fail 한 앱 케이스 1개 — g/XQ-TP-001.spec.ts XQ-FN-102');
    expect(끝줄.join('\n')).not.toMatch(/폰마다 결과가 다른/);
  });

  it('가운데부터 돌아 빨갛던 케이스가 다른 디바이스에서 처음부터 초록이면 폰 차이로 세지 않고 최종 확인으로 간다', async () => {
    const t = 판짜기(
      { 'XQ-TP-001.spec.ts': 프로시저글(정상본문), 'G-050.spec.ts': 케이스('G-050') },
      `import { readFileSync } from 'node:fs';
export const 판정 = (f, x) => {
  if (!f.includes('XQ-TP-001')) return 'pass';
  const 고침 = readFileSync('tests/' + f, 'utf8').includes('고침');
  const 둘 = x.시작 === 'XQ-FN-102' ? 빨('XQ-FN-102', '글 목록이 비어 있다') : 고침 ? 초('XQ-FN-102') : 빨('XQ-FN-102', '제목이 틀렸다');
  return [x.시작 === '' ? 초('XQ-FN-101') : 건('XQ-FN-101'), 둘, 초('XQ-FN-103')];
};`,
      { data: [{ name: 'X', note: '' }, { name: 'Y', note: '' }], units: [줄('XQ-TP-001', [], ['X']), 줄('G-050', [], ['Y'])] },
    );

    expect(await t.부르기()).toBe(1);
    await t.고치기('XQ-TP-001.spec.ts');
    await t.고치기('G-050.spec.ts');
    expect(await t.부르기()).toBe(3);
    expect(await t.부르기()).toBe(3);
    expect(t.출력()).not.toMatch(/폰 차이/);
    expect(await t.부르기()).toBe(0);
    expect(t.출력()).not.toMatch(/시작 상태 없음/);
    const 프로시저판 = t.판들().filter((l) => l.includes('XQ-TP-001')).slice(-3).map((l) => l.split(' ').slice(1, 3));
    expect(프로시저판.map(([, 시작]) => 시작)).toEqual(['XQ-FN-102', '-', '-']);
    expect(프로시저판[1]![0]).not.toBe(프로시저판[0]![0]);
    expect(프로시저판[2]![0]).not.toBe(프로시저판[1]![0]);
    expect(폰끝검사(t.결과폴더, t.트리, 'g', ['tests/g/XQ-TP-001.spec.ts', 'tests/g/G-050.spec.ts'], '앱')).toEqual([]);
  });

  it('가운데부터 실행한 프로시저의 시작 케이스가 첫 확인 전에 오류로 깨지면 시작 상태 없음으로 따로 알리고 앞 케이스를 적는다', async () => {
    const t = 판짜기(
      { 'XQ-TP-001.spec.ts': 프로시저글(정상본문) },
      `export const 판정 = (f, x) => x.시작 === 'XQ-FN-102'
  ? [건('XQ-FN-101'), 깸('XQ-FN-102', '심긴 /Pool/Walker 가 없다'), 초('XQ-FN-103')]
  : [초('XQ-FN-101'), 빨('XQ-FN-102', '체력이 줄었다'), 초('XQ-FN-103')];`,
    );

    expect(await t.부르기()).toBe(1);
    expect(t.출력()).not.toMatch(/시작 상태 없음/);
    await t.고치기('XQ-TP-001.spec.ts');
    await t.부르기();
    expect(t.판들().at(-1)).toMatch(/ XQ-FN-102 /);
    expect(t.출력()).toMatch(/시작 상태 없음 1건[^\n]*\n- g\/XQ-TP-001\.spec\.ts XQ-FN-102: 앞 케이스 XQ-FN-101 가 만들던 상태 · Error: 심긴 \/Pool\/Walker 가 없다/);
  });

  it('처음부터 실행한 판에서도 시작 케이스가 첫 확인 전에 깨졌으면 시작 상태 없음으로 알리지 않는다', async () => {
    const t = 판짜기(
      { 'XQ-TP-001.spec.ts': 프로시저글(정상본문) },
      `export const 판정 = (f, x) => [x.시작 === 'XQ-FN-102' ? 건('XQ-FN-101') : 초('XQ-FN-101'), 깸('XQ-FN-102', '/Menu/Start 를 못 찾았다'), 초('XQ-FN-103')];`,
    );

    expect(await t.부르기()).toBe(1);
    await t.고치기('XQ-TP-001.spec.ts');
    await t.부르기();
    expect(t.판들().at(-1)).toMatch(/ XQ-FN-102 /);
    expect(t.출력()).not.toMatch(/시작 상태 없음/);
  });
});

describe('폰실행 — 테스트 수정 묶음은 파일마다 한 번만 실행한다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)', () => {
  const 묶음판 = (덧env: Record<string, string>) =>
    판짜기(
      { 'XQ-TP-001.spec.ts': 프로시저글(정상본문), 'G-050.spec.ts': 케이스('G-050') },
      `import { readFileSync } from 'node:fs';
export const 판정 = (f, x) => {
  const 고침 = readFileSync('tests/' + f, 'utf8').includes('고침');
  if (f.includes('G-050')) return 고침 ? 'pass' : 'fail';
  return [x.시작 === '' ? 초('XQ-FN-101') : 건('XQ-FN-101'), 고침 ? 초('XQ-FN-102') : 빨('XQ-FN-102', '글자 수 초과 안내가 보인다'), 초('XQ-FN-103')];
};`,
      { data: [{ name: 'X', note: '' }, { name: 'Y', note: '' }], units: [줄('XQ-TP-001', [], ['X']), 줄('G-050', [], ['Y'])] },
      { AUTHORING_FIX_CASES: 'XQ-FN-102,G-050', ...덧env },
    );

  it('같이 실행하다 Fail 해도 혼자 다시 보기 · 다른 디바이스로 다시 보기 · 가운데부터 · 차수 · 최종 확인 없이, 지정한 파일만 처음부터 한 번 실행한다. 파일을 지정하지 않은 실행도 실행 직전 내용을 사본으로 남기고, 고장 내 보기는 사본을 덮지 않는다', async () => {
    const t = 묶음판({ AUTHORING_TEST_FIX: '1' });
    const 계획 = readFileSync(join(t.트리, 'tests', 'g', 'device-plan.json'), 'utf8');
    const 사본 = (f: string) => readFileSync(join(t.결과폴더, 'fix-snapshot', 'g', f), 'utf8');

    expect(await t.부르기()).toBe(1);
    for (const f of ['XQ-TP-001.spec.ts', 'G-050.spec.ts']) expect(사본(f)).toBe(readFileSync(join(t.트리, 'tests', 'g', f), 'utf8'));
    expect(t.판들().map((l) => l.split(' ').slice(2).join(' ')).sort()).toEqual(['- g/G-050.spec.ts', '- g/XQ-TP-001.spec.ts']);
    expect(new Set(t.판들().map((l) => l.split(' ')[1])).size).toBe(2);
    expect(readFileSync(join(t.트리, 'tests', 'g', 'device-plan.json'), 'utf8')).toBe(계획);
    expect(existsSync(join(t.결과폴더, 'gate3-app-차수.jsonl'))).toBe(false);

    await t.고치기('XQ-TP-001.spec.ts');
    await t.고치기('G-050.spec.ts');
    expect(await t.부르기(['g/XQ-TP-001.spec.ts'])).toBe(0);
    expect(t.판들()).toHaveLength(3);
    expect(t.판들().at(-1)).toMatch(/^gate3-app-2~\w+~1 \w+ - g\/XQ-TP-001\.spec\.ts$/);

    expect(await t.부르기(['g/XQ-TP-001.spec.ts'])).toBe(0);
    expect(t.판들()).toHaveLength(3);
    expect(t.출력()).not.toMatch(/최종 확인|계획 틀림|가운데부터/);

    const 길 = join(t.트리, 'tests', 'g', 'XQ-TP-001.spec.ts');
    const 고친글 = readFileSync(길, 'utf8');
    const 빨강줄수 = () => readFileSync(join(t.결과폴더, 'gate3-app-빨강.jsonl'), 'utf8').trim().split('\n').length;
    const 앞줄수 = 빨강줄수();
    writeFileSync(길, 고친글.replace('고침', '고장'));
    expect(await t.부르기(['g/XQ-TP-001.spec.ts'], true)).toBe(1);
    expect(빨강줄수()).toBe(앞줄수);
    expect(사본('XQ-TP-001.spec.ts')).toBe(고친글);
    expect(t.판들()).toHaveLength(4);
    writeFileSync(길, 고친글);
    expect(await t.부르기(['g/XQ-TP-001.spec.ts'])).toBe(0);
    expect(t.판들()).toHaveLength(4);
    expect(폰끝검사(t.결과폴더, t.트리, 'g', ['tests/g/XQ-TP-001.spec.ts'], '앱', true)).toEqual([]);
    const 바뀐 = ['tests/g/XQ-TP-001.spec.ts'];
    expect(폰끝검사(t.결과폴더, t.트리, 'g', 바뀐, '앱').join('\n')).toMatch(/최종 확인\(정식 실행 순서로 처음부터\)을 안 한/);
    expect(폰끝검사(t.결과폴더, t.트리, 'g', 바뀐, '앱', true)).toEqual([]);
  });

  it('고장 내 보기는 역할 계정을 쓰는 파일이 섞여도 한 번 호출로 지정한 파일을 모두 한 번씩 실행한다', async () => {
    const 관리자 = (tcId: string) => 케이스(tcId).replace("platforms: ['android']", "platforms: ['android'], account: '관리자'");
    const t = 판짜기(
      { 'G-001.spec.ts': 케이스('G-001'), 'G-002.spec.ts': 관리자('G-002'), 'G-003.spec.ts': 케이스('G-003') },
      `export const 판정 = (f) => (f === 'g/G-003.spec.ts' ? 'pass' : 'fail');`,
      { data: [{ name: 'X', note: '' }, { name: 'Y', note: '' }], units: [줄('G-001', [], ['X']), 줄('G-003', [], ['Y'])] },
      { AUTHORING_TEST_FIX: '1' },
    );
    expect(await t.부르기(['g/G-001.spec.ts', 'g/G-002.spec.ts', 'g/G-003.spec.ts'], true)).toBe(1);
    expect(t.판들().map((l) => l.split(' ').at(-1)).sort()).toEqual(['g/G-001.spec.ts', 'g/G-002.spec.ts', 'g/G-003.spec.ts']);
    expect(t.출력()).not.toMatch(/같은 명령을 다시 부른다/);
  });

  it('파일 지정은 테스트 수정 묶음에서만 받는다', async () => {
    const t = 묶음판({});
    expect(await t.부르기(['g/XQ-TP-001.spec.ts'])).toBe(2);
  });
});
