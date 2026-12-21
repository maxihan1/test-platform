// 웹 마지막 실행을 브라우저 두 곳에 나누는 검사. 일반 회원 N 이 있고 두 번째 자리가 비면 일반 회원만 쓰는 파일을 나누고, 다른 역할 파일은 두 번째 곳이 쉬는 부름에 한 곳에서 실행한다 (작성-에이전트.md "웹 마지막 실행은 일반 회원 계정이 둘이면" · AHI-F2-05)
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import { 빨강줄읽기 } from './authoring-proc-rerun.js';
import { 실행 } from './authoring-run3.js';
import { 웹기록머리 } from './authoring-run3-web-fail.js';
import { 바퀴이름 } from './authoring-trials.js';

// 다른 테스트 파일과 브라우저 자리를 같이 쓰지 않게 이 파일만의 자리 폴더(자리 둘)를 쓴다. 이 맥은 CPU 8 이라 진짜 자리도 둘뿐이다
vi.mock('./authoring-slot.js', async (원래) => {
  const 모듈 = await 원래<typeof import('./authoring-slot.js')>();
  const { tmpdir: 임시 } = await import('node:os');
  const { join: 잇기 } = await import('node:path');
  const 폴더 = 잇기(임시(), `run3-두곳-자리-${process.pid}`);
  return { ...모듈, 자리기다리기: (마감: number, _폴더?: string, _수?: number, 쉼?: number, 열쇠?: string) => 모듈.자리기다리기(마감, 폴더, 2, 쉼, 열쇠) };
});
const 자리폴더 = join(tmpdir(), `run3-두곳-자리-${process.pid}`);

const 주소 = 'http://127.0.0.1:9';
const 줄 = (role: string, loginId: string) => ({ baseUrl: 주소, role, loginId, loginPassword: 'pw' });

describe('실행 — 웹 마지막 실행을 브라우저 두 곳에 나눈다', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    rmSync(join(자리폴더, '2'), { force: true });
  });
  afterAll(() => rmSync(자리폴더, { recursive: true, force: true }));

  /** A · B 는 계정 칸이 없고 C 는 관리자를 쓴다. 가짜 Playwright 는 부를 때마다 회수 · 파일 · 일반 회원 아이디 · 기록 이름을 runs.txt 에 적고 다 Pass 로 쓴다 */
  const 준비 = () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'run3-두곳-'));
    mkdirSync(join(트리, 'tests', 'mkt'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mkt', 'A.spec.ts'), '');
    writeFileSync(join(트리, 'tests', 'mkt', 'B.spec.ts'), '');
    writeFileSync(join(트리, 'tests', 'mkt', 'C.spec.ts'), "x.meta({ account: '관리자' })\n");
    writeFileSync(join(트리, 'base.z'), '');
    const 기록 = mkdtempSync(join(tmpdir(), 'run3-두곳-기록-'));
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
const 번 = Number(process.argv.find((a) => a.startsWith('--repeat-each='))?.split('=')[1]);
const 계정 = JSON.parse(process.env.PLATFORM_ACCOUNTS ?? '[]').find((a) => a.role === '일반 회원')?.loginId ?? '-';
appendFileSync(dirname(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE) + '/runs.txt', [번, 파일들.join(','), 계정, process.env.PLATFORM_OUTPUT_ID].join(' ') + '\\n');
const 시험 = () => ({ projectName: 'desktop', status: 'expected', results: [{ duration: 10 }] });
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: { metadata: { slowApi: process.env.PLATFORM_SLOW_API === '1' } }, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: Array.from({ length: 번 }, 시험) }] })) }));
`,
    );
    writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
    vi.stubEnv('PATH', `${가짜}:${process.env.PATH ?? ''}`);
    const 찍은: string[] = [];
    vi.spyOn(console, 'log').mockImplementation((m: unknown) => void 찍은.push(String(m)));
    const env = {
      AUTHORING_GATE3_DIR: 기록,
      AUTHORING_BASE_LIST: join(트리, 'base.z'),
      PLATFORM_BASE_URL: 주소,
      PLATFORM_ACCOUNTS: JSON.stringify([줄('일반 회원', 'qa_user1'), 줄('일반 회원 2', 'qa_user2'), 줄('관리자', 'admin')]),
    };
    // 운영에서는 실행에 넘기는 env 가 곧 process.env 라 Playwright 자식도 같은 계정을 받는다
    vi.stubEnv('PLATFORM_ACCOUNTS', env.PLATFORM_ACCOUNTS);
    return { 트리, 기록, 찍은, env, 판들: () => readFileSync(join(기록, 'runs.txt'), 'utf8').trim().split('\n') };
  };

  it('두 번째 자리가 비면 일반 회원만 쓰는 A · B 를 두 곳에 나눠 같은 번호로 기록하고, 관리자를 쓰는 C 는 다음 부름에 한 곳에서 실행한다. 차수마다 같다', async () => {
    const { 트리, 기록, 찍은, env, 판들 } = 준비();

    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(3);
    expect(판들().sort()).toEqual(['1 mkt/A.spec.ts qa_user1 gate3-final-1', '1 mkt/B.spec.ts qa_user2 gate3-final-1~계정2']);
    expect(찍은.join('\n')).toContain('PC 1번 1건 · 두 번째 브라우저(일반 회원 2 · qa_user2) 1번 1건');
    expect(빨강줄읽기(기록, 웹기록머리).map((x) => x.파일).sort()).toEqual(['mkt/A.spec.ts', 'mkt/B.spec.ts']);

    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(3);
    expect(판들().slice(2)).toEqual(['1 mkt/C.spec.ts qa_user1 gate3-final-2']);
    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(3);
    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(0);
    expect(판들().slice(3).sort()).toEqual(['2 mkt/A.spec.ts qa_user1 gate3-final-3', '2 mkt/B.spec.ts qa_user2 gate3-final-3~계정2', '2 mkt/C.spec.ts qa_user1 gate3-final-4']);
    expect(new Set(readdirSync(기록).filter((n) => /^gate3-final-.*\.json$/.test(n)).map(바퀴이름))).toEqual(new Set(['gate3-final-1', 'gate3-final-2', 'gate3-final-3', 'gate3-final-4']));
  });

  it('두 번째 자리가 차 있으면 기다리지 않고 지금처럼 한 곳에서 원래 계정으로 다 실행한다', async () => {
    const { 트리, 찍은, env, 판들 } = 준비();
    mkdirSync(자리폴더, { recursive: true });
    writeFileSync(join(자리폴더, '2'), String(process.ppid));

    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(3);
    expect(판들()).toEqual(['1 mkt/A.spec.ts,mkt/B.spec.ts,mkt/C.spec.ts qa_user1 gate3-final-1']);
    expect(찍은.join('\n')).not.toContain('두 번째 브라우저');
  });
});
