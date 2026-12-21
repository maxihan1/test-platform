// 웹 · API 돌려 보기의 Fail 누적 3번 제외 · 반복 횟수 테스트 (ARL-F3-01)
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { type 돌린판, 끝검사줄들 } from './authoring-gate3.js';
import { 반복말, 빨강줄읽기, 빨강줄적기 } from './authoring-proc-rerun.js';
import { 실행 } from './authoring-run3.js';
import { 다름파일, 또Fail다름이름 } from './authoring-app-differs.js';
import { 다름정하는말 } from './authoring-helper-rewrite.js';
import { 웹기록머리, 웹다름말, 웹멈춘것들, 웹제외, 웹제외말, 웹호출기록, 이번웹줄들 } from './authoring-run3-web-fail.js';
import { 차수읽기, 차수적기 } from './authoring-rounds.js';

const 판 = (덧: Partial<돌린판> = {}): 돌린판 => ({ 기록: 'gate3-final-2.json', 시작: 2_000, 느림: true, 끝: true, 상태들: ['expected', 'expected', 'expected'], 시간들: [], 오류: null, ...덧 });
const 표찾기 = (표: Record<string, 돌린판[]>) => (파일: string, 기기: string) => 표[`${파일}|${기기}`];
const 한줄 = (파일: string, 실행: number, 오류: string | null) => ({ 파일, tcId: null, 수정: 1, 오류, 실행 });

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('이번웹줄들 — 실행 명령 호출 한 번이 Fail 1번이다 (작성-에이전트.md "웹 · API 도 Fail 이 누적 3번이면")', () => {
  it('이번 호출이 쓴 기록만 보고, PC · 휴대폰 어느 회차든 Fail 이면 파일마다 Fail 한 줄 · 건너뜀은 Pass · 끝까지 못 돈 파일은 안 적는다', () => {
    const 표 = 표찾기({
      'A|desktop': [판({ 상태들: ['expected', 'unexpected', 'expected'], 오류: '검증 실패: 금액' })],
      'B|desktop': [판()],
      'B|mobile': [판({ 상태들: ['expected', 'unexpected', 'expected'], 오류: '요소 없음' })],
      'C|desktop': [판({ 상태들: ['skipped', 'skipped', 'skipped'] })],
      'D|desktop': [판({ 기록: 'gate3-part-shop-1.json', 상태들: ['unexpected'] })],
    });
    expect(이번웹줄들(['A', 'B', 'C', 'D', 'E'], 표, ['desktop', 'mobile'], new Map([['gate3-final-2.json', 3]]), { A: 1, B: 1, C: 1, D: 1, E: 1 }, 5)).toEqual([
      한줄('A', 5, '검증 실패: 금액'),
      한줄('B', 5, '요소 없음'),
      한줄('C', 5, null),
    ]);
  });

  it('시간 상한에 잘려 그 호출의 회수를 못 채운 판은 세지 않는다. 다음 호출이 수정 없이 다시 실행한다', () => {
    const 표 = 표찾기({ 'A|desktop': [판({ 상태들: ['unexpected', 'expected'], 오류: '요소 없음' })], 'B|desktop': [판({ 기록: 'gate3-final-3.json', 상태들: ['unexpected'], 오류: '검증 실패: 금액' })] });
    expect(이번웹줄들(['A', 'B'], 표, ['desktop'], new Map([['gate3-final-2.json', 3], ['gate3-final-3.json', 1]]), { A: 1, B: 1 }, 5)).toEqual([한줄('B', 5, '검증 실패: 금액')]);
  });
});

describe('웹멈춘것들 — Fail 이 누적 3번이면 제외한다', () => {
  it('연속이 아니어도 제외한다(Fail → Pass → Fail → Fail). 그 뒤 held 를 단 파일은 뺀다', () => {
    const 기록 = mkdtempSync(join(tmpdir(), 'web-fail-'));
    빨강줄적기(기록, 웹기록머리, [한줄('mkt/A.spec.ts', 1, '요소 없음'), 한줄('mkt/A.spec.ts', 2, null), 한줄('mkt/A.spec.ts', 3, '요소 없음'), 한줄('mkt/B.spec.ts', 3, '값')]);
    expect(웹멈춘것들(기록, { 'mkt/A.spec.ts': 1, 'mkt/B.spec.ts': 1 }, new Set())).toEqual([]);
    빨강줄적기(기록, 웹기록머리, [한줄('mkt/A.spec.ts', 4, '시간 초과')]);
    expect(웹멈춘것들(기록, { 'mkt/A.spec.ts': 1, 'mkt/B.spec.ts': 1 }, new Set())).toEqual([{ 파일: 'mkt/A.spec.ts', tcId: null, 오류: '시간 초과' }]);
    expect(웹멈춘것들(기록, { 'mkt/A.spec.ts': 1 }, new Set(['mkt/A.spec.ts']))).toEqual([]);
  });

  it('기획서와 다름으로 표시한 케이스도 확인 문장 Fail 이 누적 3번이면 제외하고, 3번째 Fail 이 도우미 안이어도 도우미 없이 다시 쓰라고 하지 않는다', () => {
    const 기록 = mkdtempSync(join(tmpdir(), 'web-fail-'));
    writeFileSync(다름파일(기록), 'A\n');
    빨강줄적기(기록, 웹기록머리, [1, 2, 3].map((실행) => ({ ...한줄('mkt/A.spec.ts', 실행, '검증 실패: 금액'), 도우미: 'tests/mkt/helpers/pay.helper.ts' })));
    expect(웹제외(기록, { 'mkt/A.spec.ts': 1 }, [])).toEqual({ 대상: {}, 멈춘: [{ 파일: 'mkt/A.spec.ts', tcId: null, 오류: '검증 실패: 금액' }], 다시쓸: [] });
  });

  it('반복 횟수 줄은 앱 · 게임과 같은 형태다', () => {
    const 줄들 = [한줄('A', 1, '오류'), 한줄('A', 2, '오류'), 한줄('A', 3, '오류'), 한줄('B', 3, '오류'), 한줄('C', 3, null)];
    expect(반복말(줄들, new Set(), 3)).toBe('3회차 실행 완료 · Pass 1 · Fail 2 · 1번째 Fail 1건 · 3번 Fail 로 제외 1건');
  });
});

describe('웹제외말 — 보조는 held 를 달지 않고 돌려준다', () => {
  it('마지막은 표시 파일 경로와 held 사유 형식을, 보조는 돌려주라고 안내한다', () => {
    const 멈춘 = [{ 파일: 'mkt/A.spec.ts', tcId: null, 오류: '요소 없음' }];
    expect(웹제외말(멈춘, '마지막', '/g/spec-differs.txt')).toContain("held: '보류 — 남은 Fail(<에러 첫 줄>)'");
    expect(웹제외말(멈춘, '마지막', '/g/spec-differs.txt')).toContain('- mkt/A.spec.ts: 요소 없음');
    expect(웹제외말(멈춘, '마지막', '/g/spec-differs.txt')).toContain(`${다름정하는말} /g/spec-differs.txt 에 적고 Fail 인 채`);
    expect(웹제외말(멈춘, '보조', '/g/spec-differs.txt')).toContain('held 를 달지 않은 채');
    expect(웹제외말(멈춘, '보조', '/g/spec-differs.txt')).not.toContain("held: '보류");
  });
});

describe('웹다름말 — 웹 · API 의 기획서와 다름 표시를 앱 · 게임처럼 다룬다 (작성-앱-배우기.md "네 가지 확인")', () => {
  function 자리() {
    const 트리 = mkdtempSync(join(tmpdir(), 'web-diff-'));
    const 기록 = mkdtempSync(join(tmpdir(), 'web-diff-기록-'));
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    mkdirSync(join(트리, 'tests', 'mdw'), { recursive: true });
    const 번호들 = ['001', '002', '003'];
    writeFileSync(join(트리, 'docs', 'cases', 'MDW.md'), ['## 요구사항', '', '| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |', '|---|---|---|---|---|---|---|---|---|', ...번호들.map((n) => `| ${n} | 정상 | N1 | 로그인 상태 | 저장 | 저장된다 | MDW-REQ-${n} | MDW-FN-${n} | 2026-12-20 |`)].join('\n'));
    for (const n of 번호들) writeFileSync(join(트리, 'tests', 'mdw', `MDW-FN-${n}.spec.ts`), `import { defineCase, test } from '@platform/kit';\nexport const spec = defineCase({ tcId: 'MDW-FN-${n}', name: '저장', precondition: [], params: null, expected: null });\ntest(spec, async () => undefined);\n`);
    return { 트리, 기록 };
  }
  const 파일줄 = (n: string, 수정: number, 오류: string | null) => ({ 파일: `mdw/MDW-FN-${n}.spec.ts`, tcId: null, 수정, 오류, 실행: 수정 });

  it('기준 밖 표시는 표시 파일에서 빼고, 수정한 뒤 같은 확인 문장이 또 Fail 한 케이스는 또 Fail 표시에 적는다. 같은 것을 두 번 알리지 않는다', () => {
    const { 트리, 기록 } = 자리();
    빨강줄적기(기록, 웹기록머리, [
      파일줄('001', 1, 'Error: 검증 실패: 저장 알림이 보인다 (기대 저장됨 · 화면 저장 안 됨)'),
      파일줄('001', 2, 'Error: 검증 실패: 저장 알림이 보인다 (기대 저장됨 · 화면 오류)'),
      파일줄('002', 1, 'Error: 검증 실패: 목록'),
      파일줄('002', 2, null),
      파일줄('003', 1, 'TimeoutError: 30000ms exceeded'),
    ]);
    writeFileSync(다름파일(기록), 'MDW-FN-002\nMDW-FN-003\n');

    const 말 = 웹다름말(기록, 트리, undefined);
    expect(말).toHaveLength(2);
    expect(말[0]).toContain('기획서와 다름 표시 2건은 기준 밖이라 표시 파일에서 뺐다');
    expect(말[0]).toContain('MDW-FN-002 — 마지막 판정이 Pass 다');
    expect(말[1]).toContain('수정한 뒤 같은 확인 문장이 또 Fail 한 1건은 명령이 기획서와 다름 표시로 적었다');
    expect(말[1]).toContain('MDW-FN-001');
    expect(readFileSync(다름파일(기록), 'utf8')).toBe('');
    expect(readFileSync(join(기록, 또Fail다름이름), 'utf8')).toBe('MDW-FN-001 수정한 뒤 같은 확인 문장이 또 Fail: Error: 검증 실패: 저장 알림이 보인다\n');
    expect(웹다름말(기록, 트리, undefined)).toEqual([]);
  });

  it('가장 늦은 Fail 의 화면 값이 비었으면(null · undefined · 빈 글) 또 Fail 로 적지 않는다. Fail 이유가 없어 값 꼬리로 본다', () => {
    const { 트리, 기록 } = 자리();
    빨강줄적기(기록, 웹기록머리, [
      파일줄('001', 1, '검증 실패: 저장 알림이 보인다 (기대 "저장됨" · 화면 null)'),
      파일줄('001', 2, '검증 실패: 저장 알림이 보인다 (기대 "저장됨" · 화면 null)'),
      파일줄('002', 1, '검증 실패: 목록이 3건이다 (기대 3 · 화면 undefined)'),
      파일줄('002', 2, '검증 실패: 목록이 3건이다 (기대 3 · 화면 "")'),
      파일줄('003', 1, '검증 실패: 이름이 보인다 (기대 "가" · 화면 null)'),
      파일줄('003', 2, '검증 실패: 이름이 보인다 (기대 "가" · 화면 "나")'),
    ]);

    expect(웹다름말(기록, 트리, undefined)).toEqual([expect.stringContaining('또 Fail 한 1건은 명령이 기획서와 다름 표시로 적었다')]);
    expect(readFileSync(join(기록, 또Fail다름이름), 'utf8')).toBe('MDW-FN-003 수정한 뒤 같은 확인 문장이 또 Fail: 검증 실패: 이름이 보인다\n');
  });

  it('표시한 케이스의 확인 문장 Fail 도 반복 횟수 줄에서 n번째 Fail 로 센다. 3번 Fail 제외와 같은 집계다', () => {
    const { 트리, 기록 } = 자리();
    const 줄 = (n: number) => 파일줄('001', n, '검증 실패: 저장 알림이 보인다 (기대 "저장됨" · 화면 "실패")');
    writeFileSync(다름파일(기록), 'MDW-FN-001\n');
    빨강줄적기(기록, 웹기록머리, [줄(1)]);

    expect(웹호출기록(기록, 트리, undefined, [줄(2)], 2).반복).toBe('2회차 실행 완료 · Pass 0 · Fail 1 · 2번째 Fail 1건');
  });
});

describe('실행 — 3번 Fail 로 제외한 파일은 다시 실행하지 않는다', () => {
  it('보조 호출에서 맡은 파일이 다 제외됐으면 브라우저를 띄우지 않고 안내를 찍고 1', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'run3-'));
    mkdirSync(join(트리, 'tests', 'mkt'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mkt', 'A.spec.ts'), '');
    const 기록 = mkdtempSync(join(tmpdir(), 'run3-기록-'));
    빨강줄적기(기록, 웹기록머리, [1, 2, 3].map((n) => ({ ...한줄('mkt/A.spec.ts', n, '요소 없음'), 수정: 0 })));
    const 찍은: string[] = [];
    vi.spyOn(console, 'log').mockImplementation((m: unknown) => void 찍은.push(String(m)));

    expect(await 실행(['보조', 'shop', 'tests/mkt/A.spec.ts'], 트리, { AUTHORING_GATE3_DIR: 기록, PLATFORM_BASE_URL: 'http://127.0.0.1:9' })).toBe(1);
    expect(찍은.join('\n')).toContain('3번 Fail 로 제외 1건');
    expect(빨강줄읽기(기록, 웹기록머리)).toHaveLength(3);
  });
});

describe('실행 — 마지막 실행은 3차까지다 (2026-12-09 사용자 E1)', () => {
  it('3차를 다 했으면 고친 파일도 브라우저를 띄우지 않고 상한을 알리며, 실행하지 않은 수정이라 1 로 끝낸다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'run3-'));
    mkdirSync(join(트리, 'tests', 'mkt'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mkt', 'A.spec.ts'), '');
    writeFileSync(join(트리, 'base.z'), '');
    const 기록 = mkdtempSync(join(tmpdir(), 'run3-기록-'));
    for (const 번 of [1, 2, 3]) 차수적기(기록, 웹기록머리, { 번, 시작: 번, 대상: {} });
    const 찍은: string[] = [];
    vi.spyOn(console, 'log').mockImplementation((m: unknown) => void 찍은.push(String(m)));

    expect(await 실행(['마지막', 'mkt'], 트리, { AUTHORING_GATE3_DIR: 기록, AUTHORING_BASE_LIST: join(트리, 'base.z'), PLATFORM_BASE_URL: 'http://127.0.0.1:9' })).toBe(1);
    expect(찍은.join('\n')).toContain('[돌려 보기] 3차까지 실행했다 — 더 수정해 실행하지 않는다');
    expect(찍은.join('\n')).toContain('[돌려 보기] 3차 뒤에 수정한 파일 1개는 실행하지 않는다');
    expect(찍은.join('\n')).toContain('실행을 마쳤다(3/3차)');
    expect(찍은.join('\n')).toContain(`${다름파일(기록)} 에 적고`);
    expect(찍은.join('\n')).not.toContain('최종 확인');
    expect(차수읽기(기록, 웹기록머리)).toHaveLength(3);
  });

  it('대상 서버 주소가 없어 실행하지 못한 부름은 차수를 쓰지 않는다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'run3-'));
    mkdirSync(join(트리, 'tests', 'mkt'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mkt', 'A.spec.ts'), '');
    writeFileSync(join(트리, 'base.z'), '');
    const 기록 = mkdtempSync(join(tmpdir(), 'run3-기록-'));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await 실행(['마지막', 'mkt'], 트리, { AUTHORING_GATE3_DIR: 기록, AUTHORING_BASE_LIST: join(트리, 'base.z') })).toBe(2);
    expect(차수읽기(기록, 웹기록머리)).toEqual([]);
  });
});

describe('실행 — 테스트 수정 묶음의 마지막 실행은 파일마다 1번이다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)', () => {
  it('3번 · 차수 없이 1번 실행하고, 지정한 파일만 실행하며, 이미 실행한 파일은 다시 실행하지 않는다. 고장 낸 파일은 실행 명령이 파일을 지정하지 않은 실행 때 내용으로도 복원하고, 준비가 실패해 실행하지 못한 부름은 사본을 남기지 않는다', async () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'run3-'));
    mkdirSync(join(트리, 'tests', 'mkt'), { recursive: true });
    for (const f of ['A', 'B']) writeFileSync(join(트리, 'tests', 'mkt', `${f}.spec.ts`), '');
    writeFileSync(join(트리, 'base.z'), '');
    const 기록 = mkdtempSync(join(tmpdir(), 'run3-기록-'));
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
const 번 = Number(process.argv.find((a) => a.startsWith('--repeat-each='))?.split('=')[1]);
appendFileSync(dirname(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE) + '/runs.txt', 번 + ' ' + 파일들.join(',') + '\\n');
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: { metadata: { slowApi: process.env.PLATFORM_SLOW_API === '1' } }, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: Array.from({ length: 번 }, () => ({ projectName: 'desktop', status: 'expected', results: [{ duration: 10 }] })) }] })) }));
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    // Playwright 자식은 이 프로세스의 환경을 받는다 — PATH 는 여기서 바꾼다
    vi.stubEnv('PATH', `${가짜}:${process.env.PATH ?? ''}`);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const env = { AUTHORING_GATE3_DIR: 기록, AUTHORING_BASE_LIST: join(트리, 'base.z'), PLATFORM_BASE_URL: 'http://127.0.0.1:9', AUTHORING_TEST_FIX: '1' };
    const 판들 = () => readFileSync(join(기록, 'runs.txt'), 'utf8').trim().split('\n');

    expect(await 실행(['마지막', 'mkt', 'tests/mkt/A.spec.ts'], 트리, env)).toBe(0);
    expect(판들()).toEqual(['1 mkt/A.spec.ts']);
    expect(await 실행(['마지막', 'mkt', 'tests/mkt/A.spec.ts'], 트리, env)).toBe(0);
    expect(판들()).toEqual(['1 mkt/A.spec.ts']);
    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(0);
    expect(판들()).toEqual(['1 mkt/A.spec.ts', '1 mkt/B.spec.ts']);
    expect(차수읽기(기록, 웹기록머리)).toEqual([]);
    const 바뀐 = ['tests/mkt/A.spec.ts', 'tests/mkt/B.spec.ts'];
    expect(끝검사줄들(기록, 트리, 'mkt', 바뀐).join('\n')).toMatch(/마지막 전체 돌려 보기가 규칙대로 돌지 않았다/);
    expect(끝검사줄들(기록, 트리, 'mkt', 바뀐, true).join('\n')).not.toMatch(/마지막 전체 돌려 보기/);

    const 길 = join(트리, 'tests', 'mkt', 'A.spec.ts');
    writeFileSync(길, '// 고장\n');
    expect(await 실행(['한번', 'test-fix', 'tests/mkt/A.spec.ts', '--고장'], 트리, env)).toBe(0);
    expect(판들()).toHaveLength(3);
    expect(readFileSync(길, 'utf8')).toBe('');
    expect(await 실행(['마지막', 'mkt', 'tests/mkt/A.spec.ts'], 트리, env)).toBe(0);
    expect(판들()).toHaveLength(3);

    const B = join(트리, 'tests', 'mkt', 'B.spec.ts');
    writeFileSync(B, '// 고장\n');
    expect(await 실행(['한번', 'test-fix', 'tests/mkt/B.spec.ts', '--고장'], 트리, env)).toBe(0);
    expect(판들()).toHaveLength(4);
    expect(readFileSync(B, 'utf8')).toBe('');

    vi.spyOn(console, 'error').mockImplementation(() => {});
    writeFileSync(join(트리, 'tests', 'mkt', 'C.spec.ts'), '// 고장\n');
    expect(await 실행(['한번', 'test-fix', 'tests/mkt/C.spec.ts', '--고장'], 트리, env)).toBe(2);
    expect(판들()).toHaveLength(4);

    const 서버 = createServer((_q, r) => r.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ state: 'FAILED', note: '시드 실패' })));
    await new Promise<void>((끝) => 서버.listen(0, '127.0.0.1', 끝));
    const 준비실패 = { ...env, AUTHORING_PREP_URL: `http://127.0.0.1:${String((서버.address() as AddressInfo).port)}/prep` };
    writeFileSync(길, '// 실행하지 못한 수정\n');
    expect(await 실행(['마지막', 'mkt', 'tests/mkt/A.spec.ts'], 트리, 준비실패)).toBe(4);
    expect(await 실행(['한번', 'test-fix', 'tests/mkt/A.spec.ts'], 트리, 준비실패)).toBe(4);
    서버.close();
    expect(판들()).toHaveLength(4);
    expect(readFileSync(join(기록, 'fix-snapshot', 'mkt', 'A.spec.ts'), 'utf8')).toBe('');
    const { AUTHORING_TEST_FIX: _, ...묶음아님 } = env;
    expect(await 실행(['마지막', 'mkt', 'tests/mkt/A.spec.ts'], 트리, 묶음아님)).toBe(2);
    expect(await 실행(['한번', 'test-fix', 'tests/mkt/A.spec.ts', '--고장'], 트리, 묶음아님)).toBe(2);
  });
});
