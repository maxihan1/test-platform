// 같은 첫 오류 감지 검사 — 오류 모양 · 묶음 · 안내 줄, 그리고 폰 돌려 보기가 서로 다른 케이스 셋이 같은 오류로 빨가면 멈추는 흐름
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 다름파일 } from './authoring-app-differs.js';
import { 폰실행 } from './authoring-run3-game.js';
import { 같은오류말, 같은첫오류, 오류모양 } from './authoring-same-error.js';

describe('오류모양', () => {
  it('숫자 · 시각 · uuid · 긴 id 를 걷어 낸다', () => {
    expect(오류모양('요소를 못 찾았다: 글 12 (10:11:12) 요청 3f2a9b8c-1d2e-4f3a-8b4c-5d6e7f8a9b0c')).toBe('요소를 못 찾았다: 글 # (#:#:#) 요청 #');
    expect(오류모양('응답 id 5f8a2c91e7b3 가 없다')).toBe('응답 id # 가 없다');
    expect(오류모양('연결   끊김')).toBe('연결 끊김');
  });
});

describe('같은첫오류', () => {
  it('값만 다른 같은 오류로 서로 다른 케이스 셋이면 묶음을 돌려주고 둘이면 null 이다', () => {
    const 줄 = [['a 1', '서버가 500 으로 답했다 (요청 101)'], ['b 2', '서버가 500 으로 답했다 (요청 202)'], ['c 3', '서버가 502 으로 답했다 (요청 303)'], ['d 4', '버튼이 없다']] as const;
    expect(같은첫오류(줄)?.케이스들).toEqual(['a 1', 'b 2', 'c 3']);
    expect(같은첫오류(줄.slice(0, 2))).toBeNull();
  });

  it('같은 케이스가 여러 번 나와도 하나로 세고 오류 글이 없는 줄은 뺀다', () => {
    expect(같은첫오류([['a', '깨짐'], ['a', '깨짐'], ['a', '깨짐']])).toBeNull();
    expect(같은첫오류([['a', null], ['b', '오류 글 없음'], ['c', null]])).toBeNull();
  });

  it('안내 줄은 서버 상태부터 확인하라는 말과 종류별 명령을 싣는다', () => {
    const 묶음 = { 오류: '서버가 500 으로 답했다', 케이스들: ['a', 'b', 'c'] };
    expect(같은오류말(묶음, '앱')).toContain('서로 다른 케이스 3건이 같은 첫 오류로 Fail — 케이스를 수정하기 전에 서버 상태부터 확인한다(앱은 `npm run -s authoring:run -- 앱서버`)');
    expect(같은오류말(묶음, '게임')).toContain('references/game.md');
  });
});

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

/** 옛 꼴 케이스 파일들과 가짜 Playwright — 파일마다 정해 둔 오류로 빨갛다 */
function 판짜기(오류들: Record<string, string>) {
  const 트리 = mkdtempSync(join(tmpdir(), 'same-error-'));
  자리들.push(트리);
  mkdirSync(join(트리, 'tests', 'g'), { recursive: true });
  for (const 파일 of Object.keys(오류들)) writeFileSync(join(트리, 'tests', 'g', 파일), "export const 선언 = { platforms: ['android'] };\n");
  const 결과폴더 = join(트리, 'gate3');
  mkdirSync(결과폴더);
  writeFileSync(join(트리, 'base.z'), '');
  const 가짜 = join(트리, 'bin');
  mkdirSync(가짜);
  writeFileSync(
    join(가짜, 'pw.mjs'),
    `import { appendFileSync, writeFileSync } from 'node:fs';
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
const 오류들 = ${JSON.stringify(오류들)};
appendFileSync(process.env.AUTHORING_GATE3_DIR + '/runs.txt', 파일들.join(',') + '\\n');
const 회차 = (file) => ({ duration: 1000, error: { message: 오류들[file.slice(2)] } });
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: [{ projectName: 'android', status: 'unexpected', results: [회차(file)] }] }] })) }));
`,
  );
  writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
  mkdirSync(join(트리, '.appium-cli'));
  writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
  const 팜 = vi.fn(async (주소: string) => new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? [] : [{ serial: 'R3CR10TCVCD', state: 'OCCUPIED' }] } }), { status: 200 }));
  const env = {
    PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: join(트리, 'base.z'),
    PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test',
  };
  const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
  return { 결과폴더, 부르기: () => 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch), 찍힌: () => 말.mock.calls.map((c) => String(c[0])).join('\n') };
}

describe('폰실행 — 서로 다른 케이스 셋이 같은 첫 오류로 빨가면 중단', () => {
  it('요청 번호만 다른 같은 오류 셋이면 서버부터 보라고 안내하고 1 로 끝난다', async () => {
    const t = 판짜기({ 'A-FN-001.spec.ts': '서버가 500 으로 답했다 (요청 101)', 'A-FN-002.spec.ts': '서버가 500 으로 답했다 (요청 202)', 'A-FN-003.spec.ts': '서버가 500 으로 답했다 (요청 303)' });
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/서로 다른 케이스 3건이 같은 첫 오류로 Fail — 케이스를 수정하기 전에 서버 상태부터 확인한다\(앱은 `npm run -s authoring:run -- 앱서버`\)/);
  });

  it('오류가 서로 다르거나 기획서와 다름으로 표시한 케이스가 끼어 둘만 남으면 중단하지 않는다', async () => {
    const 다른 = 판짜기({ 'A-FN-001.spec.ts': '서버가 500 으로 답했다', 'A-FN-002.spec.ts': '버튼이 안 보인다', 'A-FN-003.spec.ts': '서버가 500 으로 답했다' });
    await 다른.부르기();
    expect(다른.찍힌()).not.toMatch(/같은 첫 오류로 Fail/);

    const 표시 = 판짜기({ 'A-FN-001.spec.ts': '서버가 500 으로 답했다', 'A-FN-002.spec.ts': '서버가 500 으로 답했다', 'A-FN-003.spec.ts': '서버가 500 으로 답했다' });
    appendFileSync(다름파일(표시.결과폴더), 'A-FN-003\n');
    await 표시.부르기();
    expect(표시.찍힌()).not.toMatch(/같은 첫 오류로 Fail/);
    expect(표시.찍힌()).toMatch(/기획서와 다름 1건은 끝 회차까지/);
  });
});
