// 폰 돌려 보기의 프로시저 몫 검사 — 케이스 판정 첨부 읽기 · 케이스마다 견주기 · 끊긴 프로시저 · 폰실행 출력과 끝 검사 (작성 §3.6 「★ 테스트 프로시저 작성」 「돌려 보기 — 프로시저 통째로 1번」)
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 구간, 선언, 절차, 프로시저글 } from '../apps/admin/src/catalog/procedure-fixture.js';
import type { 돌린판 } from './authoring-gate3.js';
import { 같은빨강들, 끊긴프로시저들, 끝남은것들, 시작케이스, 이번빨강줄들, 케이스판읽기, 프로시저판정 } from './authoring-proc-run.js';
import { 폰끝검사, 폰실행 } from './authoring-run3-game.js';
import { 돌려보기읽기 } from './authoring-trials.js';

const 첨부 = (판정: object) => ({ name: 'platform-case', contentType: 'application/json', body: Buffer.from(JSON.stringify(판정)).toString('base64') });

/** 폰 · 계정 자리가 든 기록 이름으로 판 하나 */
const 판 = (폰: string, 시작: number, 케이스들: 돌린판['케이스들']): 돌린판 => ({
  기록: `gate3-app-${시작}~${폰}~1.json`, 시작, 느림: false, 끝: false, 상태들: [케이스들?.every((k) => k.상태 === '초록') ? 'expected' : 'unexpected'], 시간들: [1000], 오류: null, ...(케이스들 && { 케이스들 }),
});

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

describe('케이스판읽기 — kit 이 남긴 판정 첨부', () => {
  it('통과 · 보류는 초록, BLOCKED 는 막힘(막은 케이스), 나머지는 빨강이고 오류 글이 없으면 틀린 확인 문장을 쓴다. 같은 케이스는 뒤 것이다', () => {
    expect(
      케이스판읽기([
        {
          attachments: [
            첨부({ tcId: 'A', status: 'FAIL', steps: [] }),
            첨부({ tcId: 'A', status: 'FAIL', steps: [{ assertions: [{ statement: '맞다', status: 'PASS' }, { statement: '사진은 4장까지다', status: 'FAIL' }] }] }),
            첨부({ tcId: 'B', status: 'NA', error: { message: 'BLOCKED' }, blockedBy: 'A' }),
            첨부({ tcId: 'C', status: 'NA', error: { message: '보류 — 쿠폰 코드를 모른다' } }),
            첨부({ tcId: 'D', status: 'NA', error: { message: 'Test timeout of 300000ms exceeded.\n자세히' } }),
            첨부({ tcId: 'E', status: 'PASS' }),
            { name: 'screenshot', body: 'eA==' },
          ],
        },
      ]),
    ).toEqual([
      { tcId: 'A', 상태: '빨강', 오류: '검증 실패: 사진은 4장까지다' },
      { tcId: 'B', 상태: '막힘', 막은: 'A', 오류: null },
      { tcId: 'C', 상태: '초록', 오류: null },
      { tcId: 'D', 상태: '빨강', 오류: 'Test timeout of 300000ms exceeded.' },
      { tcId: 'E', 상태: '초록', 오류: null },
    ]);
  });

  it('재시도가 있으면 마지막 회차 첨부만 읽는다 — 앞 회차 판정이 남지 않게', () => {
    expect(케이스판읽기([{ attachments: [첨부({ tcId: 'A', status: 'FAIL', steps: [] }), 첨부({ tcId: 'B', status: 'PASS' })] }, { attachments: [첨부({ tcId: 'A', status: 'PASS' })] }])).toEqual([
      { tcId: 'A', 상태: '초록', 오류: null },
    ]);
  });

  it('판정 첨부가 없으면(옛 꼴 · kit 이 판정 전에 죽음) undefined', () => {
    expect(케이스판읽기([{ attachments: [] }])).toBeUndefined();
    expect(케이스판읽기(undefined)).toBeUndefined();
  });
});

describe('프로시저판정 — 통째로 돈 판을 케이스마다 견준다', () => {
  const 빨강A = 판('P1', 100, [{ tcId: 'A', 상태: '빨강', 오류: '검증 실패: 사진' }, { tcId: 'B', 상태: '막힘', 막은: 'A', 오류: null }]);

  it('다른 폰이 있으면 빨간 케이스 때문에 프로시저를 그 폰에서 다시 돌린다 — 막힌 케이스는 막힘으로 남는다', () => {
    expect(프로시저판정(['A', 'B'], [빨강A], 0, ['P1', 'P2'], [1])).toEqual({
      파일: { 상태: '다시', 계정: 1, 뺄폰: 'P1' },
      케이스: [['A', { 상태: '다시', 계정: 1, 뺄폰: 'P1' }], ['B', { 상태: '막힘', 막은: 'A' }]],
    });
  });

  it('다른 폰에서 다 초록이면 빨갛던 케이스만 폰 차이이고 막혔던 케이스는 초록이다', () => {
    const 초록 = 판('P2', 200, [{ tcId: 'A', 상태: '초록', 오류: null }, { tcId: 'B', 상태: '초록', 오류: null }]);
    expect(프로시저판정(['A', 'B'], [빨강A, 초록], 0, [], [1])).toEqual({
      파일: { 상태: '폰차이', 빨간폰들: ['P1'], 오류: 'A: 검증 실패: 사진' },
      케이스: [['A', { 상태: '폰차이', 빨간폰들: ['P1'], 오류: '검증 실패: 사진' }], ['B', { 상태: '초록' }]],
    });
  });

  it('다시 볼 폰이 없으면 빨강 · 막힘으로 끝나고, 고친 뒤 판이 없으면 케이스마다 안돎이다', () => {
    expect(프로시저판정(['A', 'B'], [빨강A], 0, [], [1]).파일).toEqual({ 상태: '빨강', 오류: 'A: 검증 실패: 사진' });
    expect(프로시저판정(['A', 'B'], [빨강A], 500, [], [1])).toEqual({ 파일: { 상태: '안돎' }, 케이스: [['A', { 상태: '안돎' }], ['B', { 상태: '안돎' }]] });
  });

  it('판정 첨부가 없는 판(폰 연결에서 죽음)은 모든 케이스에 그 판의 상태를 쓴다', () => {
    const 죽음 = { ...판('P1', 100, undefined), 상태들: ['unexpected'], 오류: '세션을 못 열었다' };
    expect(프로시저판정(['A', 'B'], [죽음], 0, [], [1]).케이스).toEqual([['A', { 상태: '빨강', 오류: '세션을 못 열었다' }], ['B', { 상태: '빨강', 오류: '세션을 못 열었다' }]]);
  });

  it('보류 케이스 첨부만 남기고 죽었으면 첨부가 빠진 케이스는 그 판의 상태다 — 안 돈 케이스가 초록으로 끝나지 않는다', () => {
    const 반쯤 = { ...판('P1', 100, [{ tcId: 'H', 상태: '초록', 오류: null }]), 상태들: ['unexpected'], 오류: '앱이 꺼졌다' };
    expect(프로시저판정(['H', 'A'], [반쯤], 0, [], [1])).toEqual({
      파일: { 상태: '빨강', 오류: 'A: 앱이 꺼졌다' },
      케이스: [['H', { 상태: '초록' }], ['A', { 상태: '빨강', 오류: '앱이 꺼졌다' }]],
    });
  });
});

describe('끊긴프로시저들 — 한 번 부름의 끝에 끊긴 프로시저', () => {
  it('끊긴 뒤 끝까지 돈 판이 없으면 다음에 먼저, 혼자 돌고도 끊겼으면 못끝냄, 그 뒤 돈 판이 있거나 옛 꼴이면 빼고, 고치기 전 끊김은 안 본다', () => {
    const 끊김 = new Map([
      ['p/A.spec.ts', [{ 기록: 'a', 시작: 100, 혼자: false }]],
      ['p/B.spec.ts', [{ 기록: 'a', 시작: 100, 혼자: false }, { 기록: 'b', 시작: 200, 혼자: true }]],
      ['p/C.spec.ts', [{ 기록: 'a', 시작: 100, 혼자: false }]],
      ['p/D.spec.ts', [{ 기록: 'a', 시작: 100, 혼자: false }]],
      ['p/E.spec.ts', [{ 기록: 'a', 시작: 100, 혼자: false }]],
    ]);
    const 판들 = new Map([['p/C.spec.ts', [판('P1', 150, undefined)]]]);
    const 대상 = { 'p/A.spec.ts': 0, 'p/B.spec.ts': 0, 'p/C.spec.ts': 0, 'p/D.spec.ts': 0, 'p/E.spec.ts': 300 };
    expect(끊긴프로시저들(대상, 판들, 끊김, (f) => f !== 'p/D.spec.ts')).toEqual({ 먼저: new Set(['p/A.spec.ts']), 못끝냄: new Set(['p/B.spec.ts']) });
  });
});

describe('폰실행 · 폰끝검사 — 프로시저는 통째로 돌고 케이스로 센다', () => {
  it('빨간 케이스는 케이스 번호와 오류를, 막힌 케이스는 막은 케이스를 찍고, 끊긴 프로시저는 다음 부름에 혼자 돌아 또 끊기면 「한 번에 못 끝낸」으로 찍는다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'proc-run-'));
    자리들.push(트리);
    mkdirSync(join(트리, 'tests', 'g'), { recursive: true });
    const 본문 = 절차('글쓰기 화면을 연다') + 구간('본문없음', '본문을 비운다') + 구간('글자수초과', '본문에 501자를 넣는다') + 구간('게시확인', '게시를 누른다');
    writeFileSync(join(트리, 'tests', 'g', 'XQ-TP-001.spec.ts'), 프로시저글(본문));
    const 선언들 = 선언('본문없음', 'XQ-FN-201') + 선언('글자수초과', 'XQ-FN-202') + 선언('게시확인', 'XQ-FN-203');
    writeFileSync(join(트리, 'tests', 'g', 'XQ-TP-002.spec.ts'), 프로시저글(본문, { 선언들, procId: 'XQ-TP-002' }));
    const 결과폴더 = join(트리, 'gate3');
    mkdirSync(결과폴더);
    const 기준목록 = join(트리, 'base.z');
    writeFileSync(기준목록, '');
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    // 가짜 Playwright — 001 은 늘 시간 상한에 끊기고, 002 는 202 가 틀려 203 이 막힌다. 받은 파일을 runs.txt 에 남긴다
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, writeFileSync } from 'node:fs';
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
appendFileSync(process.env.AUTHORING_GATE3_DIR + '/runs.txt', 파일들.join(',') + '\\n');
const 첨부 = (r) => ({ name: 'platform-case', contentType: 'application/json', body: Buffer.from(JSON.stringify(r)).toString('base64') });
const 시험 = (file) => file.endsWith('001.spec.ts')
  ? { projectName: 'android', status: 'skipped', results: [{ duration: 1000, status: 'interrupted' }] }
  : { projectName: 'android', status: 'unexpected', results: [{ duration: 1000, error: { message: '검증 실패: 글자 수 초과 안내가 보인다' }, attachments: [
      첨부({ tcId: 'XQ-FN-201', status: 'PASS', steps: [] }),
      첨부({ tcId: 'XQ-FN-202', status: 'FAIL', steps: [{ assertions: [{ statement: '글자 수 초과 안내가 보인다', status: 'FAIL' }] }] }),
      첨부({ tcId: 'XQ-FN-203', status: 'NA', error: { message: 'BLOCKED' }, blockedBy: 'XQ-FN-202', steps: [] }),
    ] }] };
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: [시험(file)] }] })) }));
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    const 팜 = vi.fn(async (주소: string) => new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? [] : [{ serial: 'R3CR10TCVCD', state: 'OCCUPIED' }] } }), { status: 200 }));
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: 기준목록,
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test',
    };
    const 찍힌 = () => 말.mock.calls.map((c) => String(c[0])).join('\n');

    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(3);
    expect(찍힌()).toMatch(/앱 파일 2개\(프로시저 2개 · 케이스 6건\) 가운데 이번 2개/);
    expect(찍힌()).toMatch(/빨강 1건\n- g\/XQ-TP-002\.spec\.ts XQ-FN-202: 검증 실패: 글자 수 초과 안내가 보인다/);
    expect(찍힌()).toMatch(/막힘 1건 — 앞 케이스에 막혀 못 돌았다[^\n]*\n- g\/XQ-TP-002\.spec\.ts XQ-FN-203 \(XQ-FN-202 에 막힘\)/);
    expect(찍힌()).toMatch(/남은 것 1개 파일/);

    말.mockClear();
    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(1);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n')).toEqual(['g/XQ-TP-001.spec.ts,g/XQ-TP-002.spec.ts', 'g/XQ-TP-001.spec.ts']);
    expect(찍힌()).toMatch(/끊긴 프로시저 1개 가운데 1개를 먼저 폰마다 하나씩 혼자 돌린다/);
    expect(찍힌()).toMatch(/한 번에 못 끝낸 프로시저 1개 — [^\n]*: g\/XQ-TP-001\.spec\.ts/);
    expect(찍힌()).toMatch(/끝 한 바퀴가 남은 프로시저 1개 — 빨간 것을 고쳤거나 빨간 채 두기로 했으면 같은 명령을 한 번 더 부른다/);

    // 세 번째 부름은 끝 한 바퀴 — 못 끝낸 프로시저는 빼고, 빨간 채 둔 프로시저도 처음부터 다시 돈다
    말.mockClear();
    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(1);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n').at(-1)).toBe('g/XQ-TP-002.spec.ts');
    expect(찍힌()).toMatch(/끝 한 바퀴 — 도중에 다시 돌 것이 없어 정식 실행처럼 닿은 프로시저 1개를 처음부터 돈다/);

    // 네 번째 부름은 돌 것이 없다
    expect(await 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch)).toBe(1);
    expect(readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n')).toHaveLength(3);

    expect(폰끝검사(결과폴더, 트리, 'g', ['tests/g/XQ-TP-001.spec.ts', 'tests/g/XQ-TP-002.spec.ts'], '앱')).toEqual([
      '**⚠️ 폰에서 돌려 보지 않은 앱 케이스 4개 / 이번에 닿은 6개(프로시저 2개)** — 정식 실행에서 처음 돈다 · g/XQ-TP-001.spec.ts XQ-FN-101 · g/XQ-TP-001.spec.ts XQ-FN-102 · g/XQ-TP-001.spec.ts XQ-FN-103 · g/XQ-TP-002.spec.ts XQ-FN-203(XQ-FN-202 에 막힘)',
      '⚠️ 앞 케이스에 막혀 폰에서 못 돌려 본 앱 케이스 1개 — g/XQ-TP-002.spec.ts XQ-FN-203(XQ-FN-202 에 막힘)',
      '⚠️ 폰에서 빨간 앱 케이스 1개 — g/XQ-TP-002.spec.ts XQ-FN-202',
    ]);
  });
});

describe('가운데부터 다시 돌기 — 건너뜀 · 시작 케이스 · 끝 한 바퀴 · 같은 빨강 (작성 §3.6 「돌려 보기」 · AIM-F5-01)', () => {
  const 초 = (tcId: string) => ({ tcId, 상태: '초록' as const, 오류: null });
  const 빨 = (tcId: string, 오류 = '검증 실패: 안내') => ({ tcId, 상태: '빨강' as const, 오류 });
  const 건 = (tcId: string) => ({ tcId, 상태: '건너뜀' as const, 오류: null });
  const 막 = (tcId: string, 막은: string) => ({ tcId, 상태: '막힘' as const, 막은, 오류: null });

  it('kit 의 SKIPPED 는 빨강이 아니라 건너뜀이다', () => {
    expect(케이스판읽기([{ attachments: [첨부({ tcId: 'A', status: 'NA', error: { message: 'SKIPPED' }, steps: [] })] }])).toEqual([{ tcId: 'A', 상태: '건너뜀', 오류: null }]);
  });

  it('건너뛴 케이스는 고치기 전 기록까지 거슬러 가장 늦은 판정을 물려받고, 그 뒤 막혔으면 막힘이다', () => {
    const 앞 = 판('P1', 100, [초('A'), 빨('B'), 막('C', 'B')]);
    const 뒤 = 판('P1', 300, [건('A'), 초('B'), 초('C')]);
    expect(프로시저판정(['A', 'B', 'C'], [앞, 뒤], 200, [], [1])).toEqual({ 파일: { 상태: '초록' }, 케이스: [['A', { 상태: '초록' }], ['B', { 상태: '초록' }], ['C', { 상태: '초록' }]] });
    const 막힌뒤 = 판('P1', 400, [막('A', '공통 준비'), 초('B'), 초('C')]);
    expect(프로시저판정(['A', 'B', 'C'], [앞, 뒤, 막힌뒤], 200, [], [1]).케이스[0]).toEqual(['A', { 상태: '막힘', 막은: '공통 준비' }]);
    expect(프로시저판정(['A', 'B'], [판('P1', 300, [건('A'), 초('B')])], 200, [], [1]).케이스[0]).toEqual(['A', { 상태: '안돎' }]);
  });

  it('시작 케이스는 보류를 건너 처음으로 초록이 아닌 케이스다 — 맨 앞이거나 다 초록이거나 마지막 판이 판정을 못 남겼으면 처음부터', () => {
    const 앞 = 판('P1', 100, [초('A'), 초('H'), 빨('B'), 막('C', 'B')]);
    expect(시작케이스(['A', 'H', 'B', 'C'], new Set(['H']), [앞])).toBe('B');
    expect(시작케이스(['A', 'H', 'B', 'C'], new Set(['H']), [앞, 판('P1', 200, [건('A'), 초('B'), 빨('C')])])).toBe('C');
    expect(시작케이스(['A', 'B'], new Set(['A']), [판('P1', 100, [초('A'), 빨('B')])])).toBeNull();
    expect(시작케이스(['A', 'B'], new Set(), [판('P1', 100, [빨('A'), 빨('B')])])).toBeNull();
    expect(시작케이스(['A', 'B'], new Set(), [판('P1', 100, [초('A'), 초('B')])])).toBeNull();
    expect(시작케이스(['A', 'B'], new Set(), [판('P1', 100, [초('A'), 빨('B')]), 판('P1', 200, undefined)])).toBeNull();
    expect(시작케이스(['A', 'B'], new Set(), undefined)).toBeNull();
  });

  it('끝 한 바퀴는 고친 뒤 끝 바퀴 기록이 없는 프로시저만 — 멈춘 것은 한 번 돌았으면 끝이고 못 끝낸 것과 옛 꼴은 뺀다', () => {
    const 끝판 = (시작: number) => ({ ...판('P1', 시작, [초('A')]), 기록: 'gate3-app-끝-1~P1~1.json' });
    const 판들 = new Map([
      ['a.spec.ts', [끝판(500)]],
      ['b.spec.ts', [끝판(100)]],
      ['c.spec.ts', [판('P1', 600, [초('A')])]],
      ['d.spec.ts', [끝판(100)]],
    ]);
    const 대상 = { 'a.spec.ts': 200, 'b.spec.ts': 200, 'c.spec.ts': 200, 'd.spec.ts': 200, 'e.spec.ts': 0, 'f.spec.ts': 0 };
    expect(끝남은것들(대상, 판들, 'gate3-app', (f) => f !== 'f.spec.ts', new Set(['e.spec.ts']), new Set(['d.spec.ts']))).toEqual(['b.spec.ts', 'c.spec.ts']);
  });

  it('같은 빨강은 고친 때마다 마지막 판정으로 세어 늦은 세 판이 다 같은 줄로 빨갈 때만이다', () => {
    const 줄 = (tcId: string | null, 수정: number, 오류: string | null) => ({ 파일: 'p.spec.ts', tcId, 수정, 오류 });
    const 오 = '검증 실패: 안내';
    expect(같은빨강들([줄('B', 1, 오), 줄('B', 1, 오), 줄('B', 2, 오)])).toEqual(new Map());
    expect(같은빨강들([줄('B', 1, 오), 줄('B', 2, 오), 줄('B', 3, 오), 줄(null, 1, 'x'), 줄(null, 2, 'x'), 줄(null, 3, 'y')])).toEqual(new Map([['p.spec.ts B', 오]]));
    expect(같은빨강들([줄('B', 1, 오), 줄('B', 2, null), 줄('B', 2, 오), 줄('B', 3, 오)])).toEqual(new Map([['p.spec.ts B', 오]]));
    expect(같은빨강들([줄('B', 1, 오), 줄('B', 2, 오), 줄('B', 3, 오), 줄('B', 4, null)])).toEqual(new Map());
  });

  it('이번 부름의 판정 줄은 부른 뒤 시작한 판에서 초록 · 빨강만 — 옛 꼴은 파일 판정이다', () => {
    const 판들 = new Map([
      ['p.spec.ts', [판('P1', 50, [빨('A')]), 판('P1', 150, [건('A'), 빨('B'), 막('C', 'B')])]],
      ['o.spec.ts', [{ ...판('P1', 150, undefined), 상태들: ['unexpected'], 오류: '깨짐' }]],
    ]);
    expect(이번빨강줄들(['p.spec.ts', 'o.spec.ts'], 판들, { 'p.spec.ts': 10, 'o.spec.ts': 20 }, 100)).toEqual([
      { 파일: 'p.spec.ts', tcId: 'B', 수정: 10, 오류: '검증 실패: 안내' },
      { 파일: 'o.spec.ts', tcId: null, 수정: 20, 오류: '깨짐' },
    ]);
  });

  /** 프로시저 하나(XQ-FN-101 · 102 · 103)와 가짜 Playwright. 첫 판은 102 가 틀려 103 이 막히고 그 뒤는 다 초록이다. 늘틀림이면 늘 첫 판처럼 틀린다 */
  function 판짜기(늘틀림: boolean) {
    const 트리 = mkdtempSync(join(tmpdir(), 'proc-rerun-'));
    자리들.push(트리);
    mkdirSync(join(트리, 'tests', 'g'), { recursive: true });
    const 케이스파일 = join(트리, 'tests', 'g', 'XQ-TP-001.spec.ts');
    writeFileSync(케이스파일, 프로시저글(절차('글쓰기 화면을 연다') + 구간('본문없음', '본문을 비운다') + 구간('글자수초과', '본문에 501자를 넣는다') + 구간('게시확인', '게시를 누른다')));
    const 결과폴더 = join(트리, 'gate3');
    mkdirSync(결과폴더);
    writeFileSync(join(트리, 'base.z'), '');
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
const 시작 = process.env.PLATFORM_START_CASE ?? '';
const 판목록 = process.env.AUTHORING_GATE3_DIR + '/runs.txt';
appendFileSync(판목록, 파일들.join(',') + ' 시작=' + 시작 + ' ' + basename(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE) + '\\n');
const 틀림 = ${String(늘틀림)} || readFileSync(판목록, 'utf8').trim().split('\\n').length === 1;
const 번호들 = ['XQ-FN-101', 'XQ-FN-102', 'XQ-FN-103'];
const s = 번호들.indexOf(시작);
const 판정 = (tcId, i) => i < s ? { tcId, status: 'NA', error: { message: 'SKIPPED' }, steps: [] }
  : !틀림 || i === 0 ? { tcId, status: 'PASS', steps: [] }
  : i === 1 ? { tcId, status: 'FAIL', steps: [{ assertions: [{ statement: '글자 수 초과 안내가 보인다', status: 'FAIL' }] }] }
  : { tcId, status: 'NA', error: { message: 'BLOCKED' }, blockedBy: 'XQ-FN-102', steps: [] };
const 첨부 = (r) => ({ name: 'platform-case', contentType: 'application/json', body: Buffer.from(JSON.stringify(r)).toString('base64') });
const 회차 = { duration: 1000, attachments: 번호들.map(판정).map(첨부), ...(틀림 ? { error: { message: '검증 실패: 글자 수 초과 안내가 보인다' } } : {}) };
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: [{ projectName: 'android', status: 틀림 ? 'unexpected' : 'expected', results: [회차] }] }] })) }));
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    mkdirSync(join(트리, '.appium-cli'));
    writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    const 팜 = vi.fn(async (주소: string) => new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? [] : [{ serial: 'R3CR10TCVCD', state: 'OCCUPIED' }] } }), { status: 200 }));
    // 띄운 셸에 시작 케이스가 남아 있어도 명령이 덮어쓴다
    const env = {
      PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: join(트리, 'base.z'),
      PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test', PLATFORM_START_CASE: 'XQ-FN-103',
    };
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    return {
      트리,
      결과폴더,
      부르기: () => 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch),
      판들: () => readFileSync(join(결과폴더, 'runs.txt'), 'utf8').trim().split('\n'),
      찍힌: () => 말.mock.calls.map((c) => String(c[0])).join('\n'),
      지우기: () => 말.mockClear(),
      고치기: async () => {
        await new Promise((r) => setTimeout(r, 20));
        appendFileSync(케이스파일, `\n// 고침 ${String(Date.now())}\n`);
      },
    };
  }

  it('고친 프로시저는 틀렸던 케이스부터 돌고, 다 초록이면 끝 한 바퀴를 처음부터 한 번 돈다', async () => {
    const t = 판짜기(false);
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/끝 한 바퀴가 남은 프로시저 1개 — 빨간 것을 고쳤거나 빨간 채 두기로 했으면/);

    await t.고치기();
    t.지우기();
    expect(await t.부르기()).toBe(3);
    expect(t.찍힌()).toMatch(/가운데부터 다시 도는 프로시저 1개 — g\/XQ-TP-001\.spec\.ts\(XQ-FN-102 부터\)/);
    expect(t.찍힌()).toMatch(/끝 한 바퀴가 남은 프로시저 1개 — 같은 명령을 다시 부른다/);

    t.지우기();
    expect(await t.부르기()).toBe(0);
    expect(t.찍힌()).toMatch(/끝 한 바퀴 — 도중에 다시 돌 것이 없어/);
    expect(await t.부르기()).toBe(0);
    expect(t.판들()).toEqual([
      'g/XQ-TP-001.spec.ts 시작= gate3-app-1~R3CR10TCVCD~1.json',
      'g/XQ-TP-001.spec.ts 시작=XQ-FN-102 gate3-app-2_1~R3CR10TCVCD~1.json',
      'g/XQ-TP-001.spec.ts 시작= gate3-app-끝-1~R3CR10TCVCD~1.json',
    ]);
    expect(폰끝검사(t.결과폴더, t.트리, 'g', ['tests/g/XQ-TP-001.spec.ts'], '앱')).toEqual([]);
    const 셈 = 돌려보기읽기(t.결과폴더);
    expect('rounds' in 셈 && [셈.rounds, 셈.cases['XQ-FN-101']?.runs, 셈.cases['XQ-FN-102']?.runs]).toEqual([3, 2, 3]);
  });

  it('같은 빨강이 고쳐 돈 세 판 내내 그대로면 도중에 다시 돌지 않고, 끝 한 바퀴만 한 번 돈다', async () => {
    const t = 판짜기(true);
    expect(await t.부르기()).toBe(1);
    await t.고치기();
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).not.toMatch(/같은 빨강/);
    await t.고치기();
    t.지우기();
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/같은 빨강 1건 — 고쳐 돈 3판 내내 같은 줄로 빨갰다[^\n]*\n- g\/XQ-TP-001\.spec\.ts XQ-FN-102: 검증 실패: 글자 수 초과 안내가 보인다/);

    await t.고치기();
    expect(await t.부르기()).toBe(1);
    await t.고치기();
    expect(await t.부르기()).toBe(1);
    expect(t.판들().map((l) => l.split(' ').slice(1).join(' '))).toEqual([
      '시작= gate3-app-1~R3CR10TCVCD~1.json',
      '시작=XQ-FN-102 gate3-app-2_1~R3CR10TCVCD~1.json',
      '시작=XQ-FN-102 gate3-app-3_1~R3CR10TCVCD~1.json',
      '시작= gate3-app-끝-1~R3CR10TCVCD~1.json',
    ]);
    const 끝 = 폰끝검사(t.결과폴더, t.트리, 'g', ['tests/g/XQ-TP-001.spec.ts'], '앱').join('\n');
    expect(끝).not.toMatch(/끝 한 바퀴/);
    expect(끝).toMatch(/같은 빨강이 고쳐 돈 3판 내내 그대로라 도중에 다시 안 돌린 앱 케이스 1개 — g\/XQ-TP-001\.spec\.ts XQ-FN-102/);
  });
});
