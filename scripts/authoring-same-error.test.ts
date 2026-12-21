// 같은 첫 오류 감지 검사 — 오류 모양 · 묶음 · 안내 줄, 그리고 폰 돌려 보기가 서로 다른 케이스 셋이 같은 오류로 Fail 하면 멈추는 흐름
import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 다름파일 } from './authoring-app-differs.js';
import { 폰실행 } from './authoring-run3-game.js';
import { 같은연결이유, 같은오류말, 같은첫오류, 연결이유말, 오류모양 } from './authoring-same-error.js';

describe('오류모양', () => {
  it('숫자 · 시각 · uuid · 긴 id 를 제거한다', () => {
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

  it('케이스 쪽 결함으로 보이는 오류(판정 실패 · 요소를 못 찾음 · 요소 대기 시간 초과)는 세지 않는다', () => {
    for (const 오류 of ['검증 실패: 글자 수 안내가 보인다', 'locator.click: Timeout 30000ms exceeded.', 'element ("~로그인") still not displayed after 10000ms', 'expect(received).toHaveText(expected)', 'no such element: 버튼 12']) {
      expect(같은첫오류([['a', 오류], ['b', 오류], ['c', 오류]])).toBeNull();
    }
    for (const 오류 of ['connect ECONNREFUSED 10.0.0.5:8080', '503 Service Unavailable', 'socket hang up']) {
      expect(같은첫오류([['a', 오류], ['b', 오류], ['c', 오류]])?.케이스들).toEqual(['a', 'b', 'c']);
    }
  });

  it('서로 다른 파일이 셋이어야 한다 — 한 프로시저 안 케이스 셋은 하나로 센다', () => {
    expect(같은첫오류([['p.spec.ts A', 'socket hang up'], ['p.spec.ts B', 'socket hang up'], ['p.spec.ts C', 'socket hang up']])).toBeNull();
    expect(같은첫오류([['p.spec.ts A', 'socket hang up'], ['p.spec.ts B', 'socket hang up'], ['q.spec.ts A', 'socket hang up']])).toBeNull();
    expect(같은첫오류([['p.spec.ts A', 'socket hang up'], ['q.spec.ts A', 'socket hang up'], ['r.spec.ts A', 'socket hang up']])?.케이스들).toHaveLength(3);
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

  it('서버 오류가 아니고 모두 한 함수에서 났으면 그 함수부터 보게 하고, 함수가 나뉘거나 일부만 알면 이름 없이, 난 자리를 모르면 서버부터 본다', () => {
    // BRMO #16830 — 창 객체 함수 하나가 케이스 10건을 막았다
    const 묶음 = { 오류: '상점 창 7번 줄을 12번 끌어도 영역 안으로 못 올렸다', 케이스들: ['a', 'b', 'c'] };
    const 자리 = (함수: string, 줄 = 89) => ({ 파일: 'tests/brmo/components/hud-window.component.ts', 줄, 함수 });
    const 한곳 = 같은오류말(묶음, '게임', [자리('HUD창.줄보이게'), 자리('HUD창.줄보이게', 91), 자리('HUD창.줄보이게')]);
    expect(한곳).toContain('케이스마다 따로 수정하지 않는다. 케이스들이 같이 쓰는 함수 HUD창.줄보이게(tests/brmo/components/hud-window.component.ts:89)부터 보고 한 곳을 수정한다');
    expect(한곳).not.toContain('서버가 고장이면');
    expect(같은오류말(묶음, '게임', [자리('HUD창.줄보이게'), 자리('HUD창.열기')])).toContain('케이스들이 같이 쓰는 함수부터 보고');
    expect(같은오류말(묶음, '게임', [자리('HUD창.줄보이게'), 자리('HUD창.줄보이게')])).toContain('케이스들이 같이 쓰는 함수부터 보고');
    expect(같은오류말({ ...묶음, 오류: 'Test timeout of 120000ms exceeded.' }, '앱')).toContain('케이스를 수정하기 전에 서버 상태부터 확인한다');
    expect(같은오류말({ ...묶음, 오류: 'socket hang up' }, '앱', [자리('로그인')])).toContain('케이스를 수정하기 전에 서버 상태부터 확인한다');
  });
});

describe('같은연결이유 · 연결이유말 — 오류 글은 달라도 연결이 끊긴 Fail', () => {
  it('이유가 연결이 끊김 · 게임이 꺼짐인 서로 다른 파일이 셋이면 묶음을 반환하고, 둘이거나 한 파일의 케이스가 섞여 둘이면 null 이다', () => {
    const 줄 = [['a.spec.ts', '연결이 끊김'], ['b.spec.ts A', '연결이 끊김'], ['c.spec.ts', '연결이 끊김'], ['d.spec.ts', '요소를 못 찾음']] as const;
    expect(같은연결이유(줄)).toEqual({ 이유: '연결이 끊김', 케이스들: ['a.spec.ts', 'b.spec.ts A', 'c.spec.ts'] });
    expect(같은연결이유(줄.slice(1))).toBeNull();
    expect(같은연결이유([['p.spec.ts A', '게임이 꺼짐'], ['p.spec.ts B', '게임이 꺼짐'], ['q.spec.ts', '게임이 꺼짐']])).toBeNull();
    expect(같은연결이유([['p.spec.ts A', '게임이 꺼짐'], ['q.spec.ts', '게임이 꺼짐'], ['r.spec.ts', '게임이 꺼짐']])?.이유).toBe('게임이 꺼짐');
  });

  it('안내 줄은 케이스를 수정하지 말고 서버 · 디바이스 상태부터 보라는 말과 종류별 명령을 싣는다', () => {
    const 말 = 연결이유말({ 이유: '연결이 끊김', 케이스들: ['a', 'b', 'c'] }, '앱');
    expect(말).toContain('서로 다른 케이스 3건이 같은 이유(연결이 끊김)로 Fail');
    expect(말).toContain('케이스 · 도우미 · 화면 객체를 수정하지 않는다');
    expect(말).toContain('앱은 `npm run -s authoring:run -- 앱서버`');
    expect(연결이유말({ 이유: '게임이 꺼짐', 케이스들: ['a', 'b', 'c'] }, '게임')).toContain('references/game.md');
  });
});

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

/** 옛 형태 케이스 파일들과 가짜 Playwright — 파일마다 정해 둔 오류로 Fail 한다 */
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
  it('오류 글은 달라도 이유가 모두 연결이 끊김인 케이스 셋이면 서버 · 디바이스 상태부터 보라고 안내하고 1 을 반환한다', async () => {
    const t = 판짜기({ 'A-FN-001.spec.ts': 'socket hang up', 'A-FN-002.spec.ts': 'connect ECONNREFUSED 10.0.0.5:8080', 'A-FN-003.spec.ts': 'WebDriverError: A session is either terminated or not started' });
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).not.toMatch(/같은 첫 오류로 Fail/);
    expect(t.찍힌()).toMatch(/서로 다른 케이스 3건이 같은 이유\(연결이 끊김\)로 Fail/);
  });

  it('같은 화면 객체 주소 오류 셋은 서버 고장으로 안 읽는다', async () => {
    const t = 판짜기({ 'A-FN-001.spec.ts': 'element ("~로그인") still not displayed after 10000ms', 'A-FN-002.spec.ts': 'element ("~로그인") still not displayed after 10000ms', 'A-FN-003.spec.ts': 'element ("~로그인") still not displayed after 10000ms' });
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/Fail 3건/);
    expect(t.찍힌()).not.toMatch(/같은 첫 오류로 Fail/);
  });

  it('서버 오류 셋이면 Fail 기록 · Fail 목록을 다 찍은 뒤 안내하고 1 로 끝난다', async () => {
    const t = 판짜기({ 'A-FN-001.spec.ts': 'connect ECONNREFUSED 10.0.0.5:8080', 'A-FN-002.spec.ts': 'connect ECONNREFUSED 10.0.0.5:8081', 'A-FN-003.spec.ts': 'connect ECONNREFUSED 10.0.0.5:8082' });
    expect(await t.부르기()).toBe(1);
    const 글 = t.찍힌();
    expect(글).toMatch(/Fail 3건/);
    expect(글).toMatch(/Fail 기록 3곳/);
    expect(글.indexOf('Fail 기록')).toBeLessThan(글.indexOf('같은 첫 오류로 Fail'));
  });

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
    // 한 번 돈 뒤 그 케이스의 Fail 이 확인 문장 Fail 이 아니라(서버 오류) 표시가 기준 밖이다 — 실행 명령이 표시를 뺀다 (2026-12-09 사용자 · 6-gates.md "Fail 을 가르는 순서" 3)
    await 표시.부르기();
    expect(표시.찍힌()).toMatch(/기획서와 다름 표시 1건은 기준 밖이라 표시 파일에서 뺐다/);
  });
});

describe('폰실행 — 기획서와 다름으로 표시한 빨강은 값 다름일 때만 실패에서 뺀다', () => {
  it('첫 오류가 검증 실패면 표시한 케이스만 빨간 채여도 0 으로 끝나고, 시간 초과면 표시해도 실패로 센다', async () => {
    const 값다름 = 판짜기({ 'A-FN-001.spec.ts': '검증 실패: 글자 수 한도 안내가 보인다' });
    appendFileSync(다름파일(값다름.결과폴더), 'A-FN-001\n');
    expect(await 값다름.부르기()).toBe(0);

    const 시간초과 = 판짜기({ 'A-FN-001.spec.ts': 'Test timeout of 120000ms exceeded.' });
    appendFileSync(다름파일(시간초과.결과폴더), 'A-FN-001\n');
    expect(await 시간초과.부르기()).toBe(1);
  });
});
