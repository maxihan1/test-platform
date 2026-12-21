// 웹 실행 명령이 일반 회원 N 으로 회차가 다 Fail 한 파일을 원래 계정으로 다시 실행해 계정 차이를 가르는 검사. 보조 · 마지막 두 곳 · 한번 (작성-에이전트.md "일반 회원 N 으로 다 Fail 하면 원래 계정으로 다시 실행한다" · AHI-F2-09)
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import { 끝검사줄들 } from './authoring-gate3.js';
import { 빨강줄읽기 } from './authoring-proc-rerun.js';
import { 실행 } from './authoring-run3.js';
import { 웹기록머리 } from './authoring-run3-web-fail.js';
import { 돌려보기읽기 } from './authoring-trials.js';

// 다른 테스트 파일과 브라우저 자리를 같이 쓰지 않게 이 파일만의 자리 폴더(자리 둘)를 쓴다
vi.mock('./authoring-slot.js', async (원래) => {
  const 모듈 = await 원래<typeof import('./authoring-slot.js')>();
  const { tmpdir: 임시 } = await import('node:os');
  const { join: 잇기 } = await import('node:path');
  const 폴더 = 잇기(임시(), `run3-계정차이-자리-${process.pid}`);
  return { ...모듈, 자리기다리기: (마감: number, _폴더?: string, _수?: number, 쉼?: number, 열쇠?: string) => 모듈.자리기다리기(마감, 폴더, 2, 쉼, 열쇠) };
});
const 자리폴더 = join(tmpdir(), `run3-계정차이-자리-${process.pid}`);

const 주소 = 'http://127.0.0.1:9';
const 줄 = (role: string, loginId: string) => ({ baseUrl: 주소, role, loginId, loginPassword: 'pw' });

describe('실행 — 일반 회원 N 으로 회차가 다 Fail 한 파일을 원래 계정으로 다시 실행한다', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });
  afterAll(() => rmSync(자리폴더, { recursive: true, force: true }));

  /** A · B 는 계정 칸이 없다. 가짜 Playwright 는 일반 회원 자리가 qa_user2 이거나 트리 맨 위에 '늘Fail' 이 있으면 B 를 Fail 로, 나머지는 Pass 로 쓰고 부를 때마다 회수 · 파일 · 일반 회원 아이디 · 기록 이름을 runs.txt 에 적는다 */
  const 준비 = () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'run3-계정차이-'));
    mkdirSync(join(트리, 'tests', 'mkt'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mkt', 'A.spec.ts'), '');
    writeFileSync(join(트리, 'tests', 'mkt', 'B.spec.ts'), '');
    writeFileSync(join(트리, 'base.z'), '');
    const 기록 = mkdtempSync(join(tmpdir(), 'run3-계정차이-기록-'));
    const 가짜 = join(트리, 'bin');
    mkdirSync(가짜);
    writeFileSync(
      join(가짜, 'pw.mjs'),
      `import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
const 번 = Number(process.argv.find((a) => a.startsWith('--repeat-each='))?.split('=')[1]);
const 계정 = JSON.parse(process.env.PLATFORM_ACCOUNTS ?? '[]').find((a) => a.role === '일반 회원')?.loginId ?? '-';
appendFileSync(dirname(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE) + '/runs.txt', [번, 파일들.join(','), 계정, process.env.PLATFORM_OUTPUT_ID].join(' ') + '\\n');
const 빨강 = (file) => file === 'mkt/B.spec.ts' && (계정 === 'qa_user2' || existsSync('늘Fail'));
const 시험 = (file) => (빨강(file) ? { projectName: 'desktop', status: 'unexpected', results: [{ duration: 10, error: { message: '요소 없음: 팔로우 목록' } }] } : { projectName: 'desktop', status: 'expected', results: [{ duration: 10 }] });
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: { metadata: { slowApi: process.env.PLATFORM_SLOW_API === '1' } }, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: Array.from({ length: 번 }, () => 시험(file)) }] })) }));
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
      PLATFORM_ACCOUNTS: JSON.stringify([줄('일반 회원', 'qa_user1'), 줄('일반 회원 2', 'qa_user2')]),
    };
    // 운영에서는 실행에 넘기는 env 가 곧 process.env 라 Playwright 자식도 같은 계정을 받는다. 원래 계정으로 다시 실행할 때는 이 값을 그대로 쓴다
    vi.stubEnv('PLATFORM_ACCOUNTS', env.PLATFORM_ACCOUNTS);
    return { 트리, 기록, 찍은, env, 판들: () => readFileSync(join(기록, 'runs.txt'), 'utf8').trim().split('\n') };
  };

  it('마지막: 두 번째 곳에서 다 Fail 한 B 는 판정에서 빼고 다음 부름이 첫 곳에서 원래 계정으로 실행한다. Pass 면 계정 차이로 알리고 2차에도 B 는 첫 곳에만 넣는다', async () => {
    const { 트리, 기록, 찍은, env, 판들 } = 준비();

    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(3);
    expect(판들().sort()).toEqual(['1 mkt/A.spec.ts qa_user1 gate3-final-1', '1 mkt/B.spec.ts qa_user2 gate3-final-1~계정2']);
    expect(찍은.join('\n')).toContain('원래 계정으로 다시 실행할 Fail 1건');
    expect(찍은.join('\n')).toContain('- mkt/B.spec.ts (PC · 일반 회원 2): 요소 없음: 팔로우 목록');
    expect(찍은.join('\n')).not.toMatch(/^Fail /m);

    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(3);
    expect(판들().slice(2)).toEqual(['1 mkt/B.spec.ts qa_user1 gate3-final-2']);
    expect(찍은.join('\n')).toContain('계정 차이 1건');

    expect(await 실행(['마지막', 'mkt'], 트리, env)).toBe(0);
    expect(판들().slice(3).sort()).toEqual(['2 mkt/A.spec.ts qa_user2 gate3-final-3~계정2', '2 mkt/B.spec.ts qa_user1 gate3-final-3']);
    expect(빨강줄읽기(기록, 웹기록머리).filter((x) => x.오류 !== null)).toEqual([]);
    expect(끝검사줄들(기록, 트리, 'mkt', ['tests/mkt/A.spec.ts', 'tests/mkt/B.spec.ts']).join('\n')).not.toMatch(/마지막 전체 돌려 보기/);
    expect(돌려보기읽기(기록)).toMatchObject({ cases: { B: { last: 'pass', fail: 1 } } });
  });

  it('보조: 묶음 계정(일반 회원 2)으로 다 Fail 한 B 만 다음 부름이 원래 계정으로 실행하고, 그 부름의 다른 파일은 그다음 부름에 묶음 계정으로 실행한다', async () => {
    const { 트리, 찍은, env, 판들 } = 준비();
    const 부름 = ['보조', 'login', 'tests/mkt/A.spec.ts', 'tests/mkt/B.spec.ts'];

    expect(await 실행(부름, 트리, env)).toBe(3);
    expect(찍은.join('\n')).toContain('원래 계정으로 다시 실행할 Fail 1건');
    writeFileSync(join(트리, 'tests', 'mkt', 'A.spec.ts'), '// 수정\n');
    expect(await 실행(부름, 트리, env)).toBe(3);
    expect(찍은.join('\n')).toContain('PC 1번 1건(원래 계정)');
    expect(찍은.join('\n')).toContain('계정 차이 1건');
    expect(await 실행(부름, 트리, env)).toBe(0);
    expect(판들()).toEqual([
      '1 mkt/A.spec.ts,mkt/B.spec.ts qa_user2 gate3-part-login-1~계정2',
      '1 mkt/B.spec.ts qa_user1 gate3-part-login-2',
      '1 mkt/A.spec.ts qa_user2 gate3-part-login-3~계정2',
    ]);
  });

  it('한번: 묶음 계정으로 다 Fail 한 B 를 같은 부름 안에서 원래 계정으로 1번 더 실행해 가른다. 그 뒤 부름은 B 를 처음부터 원래 계정으로 실행하고, 원래 계정으로도 Fail 이면 보통 Fail 이다', async () => {
    const { 트리, 찍은, env, 판들 } = 준비();
    const 부름 = ['한번', 'login', 'tests/mkt/A.spec.ts', 'tests/mkt/B.spec.ts'];

    expect(await 실행(부름, 트리, env)).toBe(0);
    expect(판들()).toEqual(['1 mkt/A.spec.ts,mkt/B.spec.ts qa_user2 once-login-1~계정2', '1 mkt/B.spec.ts qa_user1 once-login-1']);
    expect(찍은.join('\n')).toContain('계정 차이 1건');
    expect(찍은.join('\n')).not.toMatch(/^Fail /m);

    writeFileSync(join(트리, '늘Fail'), '');
    찍은.length = 0;
    expect(await 실행(부름, 트리, env)).toBe(1);
    expect(판들().slice(2)).toEqual(['1 mkt/B.spec.ts qa_user1 once-login-2', '1 mkt/A.spec.ts qa_user2 once-login-2~계정2']);
    expect(찍은.join('\n')).toContain('- mkt/B.spec.ts (PC 1/1): 요소 없음: 팔로우 목록');
    expect(찍은.join('\n')).not.toContain('계정 차이');

    rmSync(join(트리, '늘Fail'));
    찍은.length = 0;
    expect(await 실행(부름, 트리, env)).toBe(0);
    expect(판들().slice(4)).toEqual(['1 mkt/B.spec.ts qa_user1 once-login-3', '1 mkt/A.spec.ts qa_user2 once-login-3~계정2']);
    expect(찍은.join('\n')).toContain('계정 차이 1건');
  });
});
