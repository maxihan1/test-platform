// 웹 마지막 실행의 1차 1회 · 마지막 수정 뒤 합쳐 3회 검사 — 판정 · 실행할 파일 선택 · 응답을 안 늦춘 1번 · Fail 줄 · 끝 검사 경고 (작성-에이전트.md "웹은 1차에 한 번씩" · AHI-F2-05)
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { type 돌린기록, type 돌린판, 끝검사줄들, 끝돌려보기경고, 파일상태보기 } from './authoring-gate3.js';
import { type 빨강줄, 멈춘것들, 반복말, 빨강줄읽기 } from './authoring-proc-rerun.js';
import { 차수읽기, 회귀들 } from './authoring-rounds.js';
import { 먼저한번차례, 빨강줄들, 실행, 웹목표, 할일고르기 } from './authoring-run3.js';
import { 웹기록머리, 이번웹줄들 } from './authoring-run3-web-fail.js';

const 수정 = 1_000;
const 값다름 = 'Error: 검증 실패: 금액이 49,999원이다';
const 판 = (덧: Partial<돌린판> = {}): 돌린판 => ({
  기록: 'gate3-final-1.json',
  시작: 2_000,
  느림: true,
  끝: true,
  상태들: ['expected'],
  시간들: [],
  오류: null,
  ...덧,
});
const 빨간 = (덧: Partial<돌린판> = {}) => 판({ 상태들: ['unexpected'], 오류: 값다름, ...덧 });
const 안늦춘 = (덧: Partial<돌린판> = {}) => 판({ 기록: 'gate3-final-2.json', 느림: false, 시작: 3_000, ...덧 });
const 보조빨강 = 판({ 기록: 'gate3-part-shop-1.json', 끝: false, 시작: 1_500, 상태들: ['unexpected'], 오류: 값다름 });
const 한기기 = (표: Record<string, 돌린판[]>) => (파일: string) => 표[파일];

describe('파일상태보기 — 마지막 수정 뒤 느린 망 회차를 합쳐 센다', () => {
  it('1차 1회와 2차 2회가 다 Pass 면 3회로 인정하고, 하나라도 Fail 이면 인정하지 않는다', () => {
    const 이차 = 판({ 기록: 'gate3-final-4.json', 시작: 4_000, 상태들: ['expected', 'expected'] });
    expect(파일상태보기([판(), 이차], 수정)).toMatchObject({ 셋: true, 끝느린회차: 3, 끝느린빨강: false });
    expect(파일상태보기([판(), { ...이차, 상태들: ['expected', 'unexpected'] }], 수정)).toMatchObject({ 셋: false, 끝느린회차: 3, 끝느린빨강: true });
  });

  it('마지막 수정 전 기록 · 응답을 안 늦춘 회차 · 보조 한 판은 세지 않는다', () => {
    expect(파일상태보기([판({ 시작: 500 }), 판({ 시작: 4_000, 상태들: ['expected', 'expected'] })], 수정)).toMatchObject({ 셋: false, 끝느린회차: 2 });
    expect(파일상태보기([판(), 안늦춘({ 상태들: ['expected', 'expected'] })], 수정)).toMatchObject({ 셋: false, 끝느린회차: 1 });
    expect(파일상태보기([판({ 기록: 'gate3-part-shop-1.json', 끝: false, 상태들: ['expected', 'expected'] }), 판({ 시작: 3_000 })], 수정)).toMatchObject({ 셋: false, 끝느린회차: 1 });
  });

  it('끝먼저한번 — 느린 망 1회가 확인 문장으로 Fail 하고 그 뒤 응답을 안 늦춘 실행이 없을 때만이다', () => {
    expect(파일상태보기([빨간()], 수정).끝먼저한번).toBe(true);
    expect(파일상태보기([빨간(), 안늦춘()], 수정).끝먼저한번).toBe(false);
    expect(파일상태보기([빨간({ 오류: 'Test timeout of 30000ms exceeded.' })], 수정).끝먼저한번).toBe(false);
    expect(파일상태보기([빨간({ 상태들: ['unexpected', 'unexpected', 'unexpected'] })], 수정).끝먼저한번).toBe(false);
    expect(파일상태보기([빨간({ 시작: 500 })], 수정).끝먼저한번).toBe(false);
    // 보조 한 판 뒤에 이미 응답을 안 늦춘 1번을 했으면 수정마다 한 번이라 또 하지 않는다
    expect(파일상태보기([보조빨강, 안늦춘(), 빨간({ 기록: 'gate3-final-3.json', 시작: 4_000 })], 수정).끝먼저한번).toBe(false);
  });

  it('1차 느린 망 1회와 응답을 안 늦춘 1번이 같은 확인 문장이면 2회로 마치고, Fail 은 두 기록을 합쳐 센다', () => {
    const 같은 = 파일상태보기([빨간(), 안늦춘({ 상태들: ['unexpected'], 오류: 값다름 })], 수정);
    expect(같은).toMatchObject({ 같은빨강끝: true, 끝실패: 2 });
    expect(파일상태보기([빨간({ 시작: 500 }), 판({ 시작: 4_000, 상태들: ['expected', 'unexpected'] })], 수정).끝실패).toBe(1);
  });

  it('응답을 안 늦춘 1번 뒤에 늦춘 회차가 돌았으면 그 1번의 Fail 은 세지 않는다. 먼저 본 1번일 뿐이다', () => {
    const 뒤에셋 = 파일상태보기([안늦춘({ 시작: 1_800, 상태들: ['unexpected'], 오류: 'Test timeout of 30000ms exceeded.' }), 판({ 시작: 3_000, 상태들: ['expected', 'expected', 'expected'] })], 수정);
    expect(뒤에셋).toMatchObject({ 셋: true, 끝실패: 0 });
  });
});

describe('할일고르기 · 먼저한번차례 — 웹 마지막은 1차 1회, 2차부터 모자란 만큼', () => {
  it('웹목표 — 1차는 1회, 2차부터 합쳐 3회', () => {
    expect([1, 2, 3].map(웹목표)).toEqual([1, 3, 3]);
  });

  it('1차는 마지막 기록이 없는 파일과 응답을 안 늦춘 1번을 기다리는 파일만 고른다. 그 밖의 Fail 은 수정하기 전에는 다시 실행하지 않는다', () => {
    const 표 = 한기기({
      A: [],
      B: [판()],
      C: [빨간()],
      D: [빨간({ 오류: 'locator.click: Timeout 10000ms exceeded.' })],
      E: [빨간(), 안늦춘()],
      F: [빨간(), 안늦춘({ 상태들: ['unexpected'], 오류: 값다름 })],
      G: [빨간(), 안늦춘({ 상태들: ['unexpected'], 오류: 'Error: 검증 실패: 안내가 보인다' })],
    });
    const 대상 = Object.fromEntries([...'ABCDEFG'].map((f) => [f, 수정]));
    expect(할일고르기(대상, 표, '마지막', false, 1)).toEqual(['A', 'C']);
  });

  it('2차는 1차 Pass 를 나머지 2회, 수정한 파일을 3회 고르고, 모자란 회수가 같은 파일끼리 많이 모자란 것부터 실행한다', () => {
    const 표 = 한기기({
      B: [판()],
      H: [판({ 시작: 500 })],
      I: [판(), 판({ 시작: 4_000, 상태들: ['expected', 'expected'] })],
      J: [판(), 판({ 시작: 4_000, 상태들: ['expected', 'unexpected'] })],
    });
    expect(할일고르기({ B: 수정, H: 수정, I: 수정, J: 수정 }, 표, '마지막', false, 3)).toEqual(['B', 'H']);
    expect(먼저한번차례(['B', 'H'], { B: 수정, H: 수정 }, 표, 3)).toEqual({ 파일들: ['H'], 번: 3, 느림: true });
    expect(먼저한번차례(['B'], { B: 수정 }, 표, 3)).toEqual({ 파일들: ['B'], 번: 2, 느림: true });
  });

  it('1차 확인 문장 Fail 은 응답을 안 늦추고 1번 먼저, 남은 1차 파일은 느린 망 1회', () => {
    const 표 = 한기기({ A: [], C: [빨간()] });
    expect(먼저한번차례(['A', 'C'], { A: 수정, C: 수정 }, 표, 1)).toEqual({ 파일들: ['C'], 번: 1, 느림: false });
    expect(먼저한번차례(['A'], { A: 수정 }, 표, 1)).toEqual({ 파일들: ['A'], 번: 1, 느림: true });
  });

  it('API(목표 없음)는 지금처럼 3회를 이어 실행한다. 1회 기록이 있어도 3회로 다시 고른다', () => {
    const 표 = 한기기({ A: [판()], C: [빨간()] });
    expect(할일고르기({ A: 수정, C: 수정 }, 표, '마지막')).toEqual(['A', 'C']);
    expect(먼저한번차례(['A', 'C'], { A: 수정, C: 수정 }, 표)).toEqual({ 파일들: ['A', 'C'], 번: 3, 느림: true });
  });
});

describe('빨강줄들 — 응답을 안 늦춘 1번이 Pass 여도 앞 Fail 을 싣는다', () => {
  it('느린 망 마지막 기록의 Fail 줄 끝에 기다림 부족 의심을 붙인다. 보조 한 판의 Fail 은 다시 실행하므로 싣지 않는다', () => {
    const 표: Record<string, 돌린판[]> = { E: [빨간(), 안늦춘()], K: [보조빨강, 안늦춘()] };
    expect(빨강줄들({ E: 수정, K: 수정 }, (f) => 표[f], ['desktop'], '/트리')).toEqual([`- E (PC 1/1): ${값다름} · 응답을 늦추지 않은 1번은 Pass(기다림 부족 의심)`]);
  });
});

describe('응답을 안 늦추고 다시 본 1번은 앞 Fail 을 다시 본 것이라 Fail 누적에 따로 넣지 않는다', () => {
  const 줄 = (실행: number, 덧: Partial<빨강줄> = {}): 빨강줄 => ({ 파일: 'B', tcId: null, 수정, 오류: 값다름, 실행, ...덧 });

  it('이번웹줄들 — 다시 본 파일의 이번 기록이 다 응답을 안 늦춘 것일 때만 줄에 표시한다', () => {
    const 표: Record<string, 돌린판[]> = { B: [안늦춘({ 상태들: ['unexpected'], 오류: 'Test timeout of 30000ms exceeded.' })], C: [안늦춘(), 판({ 기록: 'gate3-final-3.json' })] };
    const 회수 = new Map([['gate3-final-2.json', 1], ['gate3-final-3.json', 1]]);
    const 줄들 = 이번웹줄들(['B', 'C'], (f) => 표[f], ['desktop'], 회수, { B: 수정, C: 수정 }, 3_000, new Set(['B', 'C']));
    expect(줄들.map((x) => x.다시 ?? null)).toEqual(['안늦춤', null]);
  });

  it('1차 1번 Fail · 다시 본 1번 Fail · 2차 Fail 이면 누적 2번이라 제외하지 않는다. 진행 줄에는 따로 붙인다', () => {
    const 표시 = [줄(1), 줄(2, { 오류: 'Test timeout of 30000ms exceeded.', 다시: '안늦춤' }), 줄(3)];
    const 표시없음 = [줄(1), 줄(2, { 오류: 'Test timeout of 30000ms exceeded.' }), 줄(3)];
    expect(멈춘것들(표시, { B: 수정 }, () => new Set())).toEqual([]);
    expect(멈춘것들(표시없음, { B: 수정 }, () => new Set())).toHaveLength(1);
    expect(반복말(표시.slice(0, 2), new Set(), 2)).toContain('응답을 늦추지 않고 다시 본 Fail 1건');
  });
});

describe('회귀들 — 웹은 그 사이 케이스나 쓰는 파일이 변경된 Fail 만 회귀다', () => {
  const 줄 = (실행: number, 때: number, 오류: string | null, 덧: Partial<빨강줄> = {}): 빨강줄 => ({ 파일: 'mkt/A.spec.ts', tcId: null, 수정: 때, 오류, 실행, ...덧 });

  it('1차 Pass 뒤 변경 없이 2차에 Fail 한 것은 가끔 Fail 이라 넣지 않는다. 앱 · 게임(기본)은 그대로다', () => {
    expect(회귀들([줄(1, 5, null), 줄(30, 5, 값다름)], 20, 30, new Set(), true)).toEqual([]);
    expect(회귀들([줄(1, 5, null), 줄(30, 25, 값다름)], 20, 30, new Set(), true)).toHaveLength(1);
    expect(회귀들([줄(1, 5, null), 줄(30, 5, 값다름)], 20, 30, new Set())).toHaveLength(1);
  });

  it('응답을 안 늦추고 다시 본 1번은 그 차수 판정이 아니다. 1차 Fail 뒤 다시 본 1번이 Pass 여도 수정 뒤 2차 Fail 은 회귀가 아니다', () => {
    expect(회귀들([줄(1, 5, 값다름), 줄(2, 5, null, { 다시: '안늦춤' }), 줄(30, 25, 값다름)], 20, 30, new Set(), true)).toEqual([]);
  });
});

describe('끝돌려보기경고 — 마지막 수정 뒤 마지막 기록을 합쳐 본다', () => {
  const 아침 = '2026-12-19T09:00:00.000Z';
  const 점심 = '2026-12-19T12:00:00.000Z';
  const 앞수정 = { 'mkt/A.spec.ts': Date.parse(아침) - 60_000 };
  const 기록 = (이름: string, 상태들: string[], 시작: string, 느림 = true, 오류 = 값다름): 돌린기록 => ({
    이름,
    글: JSON.stringify({
      config: { workers: 1, metadata: { slowApi: 느림 } },
      stats: { startTime: 시작 },
      suites: [{ file: 'mkt/A.spec.ts', specs: 상태들.map((status) => ({ tests: [{ projectName: 'desktop', status, results: [{ duration: 1000, ...(status === 'unexpected' ? { error: { message: 오류 } } : {}) }] }] })) }],
    }),
  });

  it('1차 1회와 2차 2회가 다 Pass 면 경고가 없다', () => {
    expect(끝돌려보기경고([기록('gate3-final-1.json', ['expected'], 아침), 기록('gate3-final-5.json', ['expected', 'expected'], 점심)], 앞수정)).toBeNull();
  });

  it('응답을 안 늦춘 1번이 Pass 여도 앞 Fail 을 세고, 일부러 안 늦춘 1번을 늦추지 않고 돈 파일로 세지 않는다', () => {
    const 경고 = 끝돌려보기경고([기록('gate3-final-1.json', ['unexpected'], 아침), 기록('gate3-final-2.json', ['expected'], 점심, false)], 앞수정);
    expect(경고).toMatch(/마지막 수정 뒤 합쳐 3번 Pass 하지 못한 파일 1개 · 실패 1회/);
    expect(경고).not.toMatch(/늦추지 않고 돈 파일/);
  });

  it('응답을 안 늦춘 1번이 Fail 해도 그 뒤 늦춘 3회가 다 Pass 면 경고가 없다', () => {
    expect(끝돌려보기경고([기록('gate3-final-1.json', ['unexpected'], 아침, false, 'Test timeout of 30000ms exceeded.'), 기록('gate3-final-2.json', ['expected', 'expected', 'expected'], 점심)], 앞수정)).toBeNull();
  });

  it('같은 확인 문장으로 두 번 Fail 해 2회로 마친 파일은 두 기록의 Fail 을 합쳐 센다', () => {
    const 경고 = 끝돌려보기경고([기록('gate3-final-1.json', ['unexpected'], 아침), 기록('gate3-final-2.json', ['unexpected'], 점심, false)], 앞수정);
    expect(경고).toMatch(/실패 2회 · 같은 확인 문장으로 두 번 Fail 해 3번을 안 채운 파일 1개/);
  });
});

describe('실행 — 가짜 Playwright 로 마지막 실행 전체를 돌린다', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  /** 응답을 늦춘 실행에서만 '기다림없음' 이 적힌 케이스 파일이 확인 문장으로 Fail 한다. 트리 맨 위에 '흔들림' 파일이 있으면 A 의 마지막 회차가 Fail 한다(변경 없이 가끔 Fail). 부를 때마다 회수 · 늦춤 · 파일을 runs.txt 에 적는다 */
  const 준비 = () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'run3-웹-'));
    mkdirSync(join(트리, 'tests', 'mkt'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mkt', 'A.spec.ts'), '');
    writeFileSync(join(트리, 'tests', 'mkt', 'B.spec.ts'), '// 기다림없음\n');
    writeFileSync(join(트리, 'base.z'), '');
    const 기록 = mkdtempSync(join(tmpdir(), 'run3-웹-기록-'));
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
const 번 = Number(process.argv.find((a) => a.startsWith('--repeat-each='))?.split('=')[1]);
const 느림 = process.env.PLATFORM_SLOW_API === '1';
appendFileSync(dirname(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE) + '/runs.txt', 번 + (느림 ? ' 느림 ' : ' 안늦춤 ') + 파일들.join(',') + '\\n');
const 흔들림 = existsSync('흔들림');
const 빨강 = (message) => ({ projectName: 'desktop', status: 'unexpected', results: [{ duration: 10, error: { message } }] });
const 시험 = (file, i) => (느림 && readFileSync(join('tests', file), 'utf8').includes('기다림없음') ? 빨강('Error: 검증 실패: 목록에 새 글이 보인다') : 흔들림 && file === 'mkt/A.spec.ts' && i === 번 - 1 ? 빨강('locator.click: Timeout 10000ms exceeded.') : { projectName: 'desktop', status: 'expected', results: [{ duration: 10 }] });
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: { metadata: { slowApi: 느림 } }, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: Array.from({ length: 번 }, (_, i) => 시험(file, i)) }] })) }));
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    // Playwright 자식은 이 프로세스의 환경을 받는다 — PATH 는 여기서 바꾼다
    vi.stubEnv('PATH', `${가짜}:${process.env.PATH ?? ''}`);
    const 찍은: string[] = [];
    vi.spyOn(console, 'log').mockImplementation((m: unknown) => void 찍은.push(String(m)));
    const env = { AUTHORING_GATE3_DIR: 기록, AUTHORING_BASE_LIST: join(트리, 'base.z'), PLATFORM_BASE_URL: 'http://127.0.0.1:9' };
    return { 트리, 기록, 찍은, env, 판들: () => readFileSync(join(기록, 'runs.txt'), 'utf8').trim().split('\n') };
  };

  it('웹은 1차에 파일마다 1번 · 확인 문장 Fail 은 응답을 안 늦추고 1번 더 실행하고, 수정 뒤 2차는 수정한 파일 3번과 1차 Pass 2번을 따로 실행해 끝 검사 경고가 없다', async () => {
    const { 트리, 기록, 찍은, env, 판들 } = 준비();

    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(3);
    expect(판들()).toEqual(['1 느림 mkt/A.spec.ts,mkt/B.spec.ts']);
    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(1);
    expect(판들().slice(1)).toEqual(['1 안늦춤 mkt/B.spec.ts']);
    expect(찍은.join('\n')).toContain('- mkt/B.spec.ts (PC 1/1): Error: 검증 실패: 목록에 새 글이 보인다 · 응답을 늦추지 않은 1번은 Pass(기다림 부족 의심)');
    expect(빨강줄읽기(기록, 웹기록머리).filter((x) => x.파일 === 'mkt/B.spec.ts').map((x) => x.다시 ?? null)).toEqual([null, '안늦춤']);

    writeFileSync(join(트리, 'tests', 'mkt', 'B.spec.ts'), '// 기다림 넣음\n');
    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(3);
    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(0);
    expect(판들().slice(2)).toEqual(['3 느림 mkt/B.spec.ts', '2 느림 mkt/A.spec.ts']);
    expect(차수읽기(기록, 웹기록머리).map((c) => c.번)).toEqual([1, 2]);
    expect(끝검사줄들(기록, 트리, 'mkt', ['tests/mkt/A.spec.ts', 'tests/mkt/B.spec.ts']).join('\n')).not.toMatch(/마지막 전체 돌려 보기/);
  });

  it('웹 1차 Fail 을 수정하지 않으면 2차에 다시 실행하지 않고 1차 Pass 만 나머지 2번을 실행한다', async () => {
    const { 트리, 찍은, env, 판들 } = 준비();

    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(3);
    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(1);
    expect(찍은.join('\n')).toContain('수정할 것이 없어도 다시 부른다');
    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(1);
    expect(판들()).toEqual(['1 느림 mkt/A.spec.ts,mkt/B.spec.ts', '1 안늦춤 mkt/B.spec.ts', '2 느림 mkt/A.spec.ts']);
  });

  it('웹 1차가 다 Pass 면 다 돌았다로 마치지 않고 3 을 돌려주고, 다음 부름이 2차에 나머지 2번을 실행한다. 변경 없이 2차에 Fail 한 것은 회귀로 알리지 않는다', async () => {
    const { 트리, 찍은, env, 판들 } = 준비();
    writeFileSync(join(트리, 'tests', 'mkt', 'B.spec.ts'), '');

    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(3);
    expect(찍은.join('\n')).not.toContain('다 돌았다');
    writeFileSync(join(트리, '흔들림'), '');
    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(1);
    expect(판들()).toEqual(['1 느림 mkt/A.spec.ts,mkt/B.spec.ts', '2 느림 mkt/A.spec.ts,mkt/B.spec.ts']);
    expect(찍은.join('\n')).toContain('- mkt/A.spec.ts');
    expect(찍은.join('\n')).not.toContain('앞 차수에서 Pass 였는데');
  });

  it('API 는 1차부터 파일마다 3번을 이어 실행한다', async () => {
    const { 트리, env, 판들 } = 준비();

    expect(await 실행(['마지막', 'mkt'], 트리, { ...env, PLATFORM_API_AUTHS: '[{}]' })).toBe(1);
    expect(판들()).toEqual(['3 느림 mkt/A.spec.ts,mkt/B.spec.ts']);
  });
});
