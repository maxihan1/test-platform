// 앱 첫 화면 받아 두기 검사 — 파일로 남기고 · 앱 없는 서비스는 아무것도 안 바꾸고 · 못 읽어도 작성은 가고 · 프롬프트 절을 싣는다
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PC게임못함, 게임화면받기, 게임화면파일, 받은빌드이름, 받은팜토큰, 앱링크갈기, 앱링크파일, 앱맵받기, 앱맵파일, 앱화면받기, 앱화면파일, 요청표시환경, 잡은폰놓기, 탐색환경, 팜토큰파일 } from './authoring-app-screen.js';
import { 디바이스작성인가 } from './authoring-device-runs.js';
import { 줄프롬프트 } from './authoring-prompt.js';

const 서버 = { 주소기지: 'http://admin:3000', 토큰: 't' };

let 자료 = '';
beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'appscreen-'));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  rmSync(자료, { recursive: true, force: true });
});

const 서버가 = (몸: unknown, status = 200) => {
  const 부름 = vi.fn(async () => new Response(JSON.stringify(몸), { status }));
  vi.stubGlobal('fetch', 부름);
  return 부름;
};

describe('앱화면받기', () => {
  it('화면을 받으면 자료 폴더 app-screen.txt 에 쓰고 「비밀번호: 값」 형태는 가린다', async () => {
    const 부름 = 서버가({ screen: '화면 1080x2400 · 요소 1개\nTextView text="관리자 비밀번호: Adm1n!pass"', reason: null });

    const 결과 = await 앱화면받기(서버, 7, 자료);

    expect(결과).toEqual({ 글: 앱화면파일(자료) });
    expect(readFileSync(앱화면파일(자료), 'utf8')).toContain('화면 1080x2400');
    expect(readFileSync(앱화면파일(자료), 'utf8')).not.toContain('Adm1n!pass');
    expect(부름).toHaveBeenCalledTimes(1);
    expect((부름.mock.calls[0] as unknown as [string])[0]).toBe('http://admin:3000/api/authoring/requests/7/app-screen');
  });

  it('앱이 없는 서비스(화면도 이유도 없음)는 아무것도 안 한다', async () => {
    서버가({ screen: null, reason: null });

    expect(await 앱화면받기(서버, 7, 자료)).toBeUndefined();
    expect(existsSync(앱화면파일(자료))).toBe(false);
  });

  it('서버가 읽지 못한 이유를 말하면 그대로 돌려준다 — 작성은 간다', async () => {
    서버가({ screen: null, reason: '디바이스가 다른 실행에 쓰이는 중이다' });

    expect(await 앱화면받기(서버, 7, 자료)).toEqual({ 못읽음: '디바이스가 다른 실행에 쓰이는 중이다' });
    expect(existsSync(앱화면파일(자료))).toBe(false);
  });

  it('앞 실행이 남긴 화면 파일은 이번에 못 읽었으면 지운다', async () => {
    서버가({ screen: '옛 화면', reason: null });
    await 앱화면받기(서버, 7, 자료);
    expect(existsSync(앱화면파일(자료))).toBe(true);

    서버가({ screen: null, reason: '디바이스가 다른 실행에 쓰이는 중이다' });
    await 앱화면받기(서버, 7, 자료);

    expect(existsSync(앱화면파일(자료))).toBe(false);
  });

  it('옛 서버(404) · 끊김은 프롬프트를 안 바꾼다 — 앱이 있는지도 모른다', async () => {
    서버가({ error: 'NOT_FOUND' }, 404);
    expect(await 앱화면받기(서버, 7, 자료)).toBeUndefined();

    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed');
    });
    expect(await 앱화면받기(서버, 7, 자료)).toBeUndefined();
  });
});

describe('앱맵받기 — 앱 조작 맵 글 (도메인/작성 §3.6 「★ 앱 탐색」)', () => {
  it('맵 글을 자료 폴더 app-route.txt 로 받는다', async () => {
    const 부름 = 서버가({ text: '# 앱 조작 맵 — 줄 1개\n\n## 이동 (MOVE) — 1줄\n- app:.MainActivity/홈 → 「알림」 탭 누르기 → app:.MainActivity/알림 · 확인\n' });

    await 앱맵받기(서버, 7, 자료);

    expect((부름.mock.calls[0] as unknown as [string])[0]).toBe('http://admin:3000/api/authoring/requests/7/app-route');
    expect(readFileSync(앱맵파일(자료), 'utf8')).toContain('- app:.MainActivity/홈 → 「알림」 탭 누르기 → app:.MainActivity/알림 · 확인');
  });

  it('못 받으면 앞 실행이 남긴 맵을 지워 낡은 길을 안 보인다 — 작성은 간다', async () => {
    writeFileSync(앱맵파일(자료), '옛 맵');
    서버가({ error: 'NOT_APP_SERVICE' }, 400);

    await expect(앱맵받기(서버, 7, 자료)).resolves.toBeUndefined();

    expect(existsSync(앱맵파일(자료))).toBe(false);
  });

  it('그 이름에 폴더가 심겨 있어도 작성은 간다', async () => {
    mkdirSync(앱맵파일(자료));
    서버가({ text: '# 앱 조작 맵 — 줄 0개\n' });

    await expect(앱맵받기(서버, 7, 자료)).resolves.toBeUndefined();

    expect(readFileSync(앱맵파일(자료), 'utf8')).toBe('# 앱 조작 맵 — 줄 0개\n');
  });

  it('토큰 거절(401)은 삼키지 않고 던진다 — 줄 돌기가 보고 멈춘다', async () => {
    서버가({ error: 'UNAUTHORIZED' }, 401);

    await expect(앱맵받기(서버, 7, 자료)).rejects.toThrow('(401)');
  });
});

describe('앱 링크 갈아 끼우기 — 서명 링크는 2시간이라 작성 동안 다시 받는다 (도메인/작성 §3.6 「앱 화면」 「링크 갈아 끼우기」)', () => {
  const 탐색 = { url: 'http://host.docker.internal:4723/wd/hub', app: 'https://qa.test/api/builds/1/apk?exp=1&sig=old' };
  afterEach(() => vi.useRealTimers());

  it('첫 화면을 받으면 링크를 링크 파일에 쓰고, 탐색이 없으면 앞 실행의 파일도 지운다', async () => {
    서버가({ screen: null, reason: '디바이스 팜에 빈 폰이 없습니다', appium: 탐색 });
    await 앱화면받기(서버, 7, 자료);
    expect(readFileSync(앱링크파일(자료), 'utf8')).toBe(탐색.app);

    서버가({ screen: null, reason: null });
    await 앱화면받기(서버, 7, 자료);
    expect(existsSync(앱링크파일(자료))).toBe(false);
  });

  it('띄울 때 한 번 · 30분마다 같은 빌드 번호로 app-link 를 불러 파일을 새 링크로 바꾸고, 못 받으면 앞 링크를 두고, 끄면 더 안 부른다', async () => {
    vi.useFakeTimers();
    writeFileSync(앱링크파일(자료), 탐색.app);
    서버가({ app: 'https://qa.test/api/builds/1/apk?exp=2&sig=new' });
    const 끄기 = 앱링크갈기(서버, 7, 자료, { 글: 'x', 탐색 });
    await vi.advanceTimersByTimeAsync(0);
    expect(readFileSync(앱링크파일(자료), 'utf8')).toBe('https://qa.test/api/builds/1/apk?exp=2&sig=new');

    const 부름 = 서버가({ app: 'https://qa.test/api/builds/1/apk?exp=3&sig=new' });
    await vi.advanceTimersByTimeAsync(29 * 60_000);
    expect(부름).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60_000);
    expect((부름.mock.calls[0] as unknown as [string])[0]).toBe('http://admin:3000/api/authoring/requests/7/app-link?build=1');
    expect(readFileSync(앱링크파일(자료), 'utf8')).toBe('https://qa.test/api/builds/1/apk?exp=3&sig=new');

    서버가({ error: 'NOT_RUNNING' }, 409);
    await vi.advanceTimersByTimeAsync(30 * 60_000);
    expect(readFileSync(앱링크파일(자료), 'utf8')).toBe('https://qa.test/api/builds/1/apk?exp=3&sig=new');
    expect(readdirSync(자료)).toEqual(['app-link.txt']);

    끄기();
    const 뒤 = 서버가({ app: 'https://qa.test/api/builds/1/apk?exp=3&sig=late' });
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(뒤).not.toHaveBeenCalled();
  });

  it('app-link 가 준 빌드 이름을 처음 것으로 받아 둔다 — 링크에 빌드가 없으면(앱 파일 경로) 안 받는다 · 첫 화면을 다시 받으면 비운다 (APP-F4-05)', async () => {
    vi.useFakeTimers();
    서버가({ app: 'https://qa.test/api/builds/1/apk?exp=2&sig=new', buildNo: '1.4.0-57' });
    const 끄기 = 앱링크갈기(서버, 7, 자료, { 글: 'x', 탐색 });
    await vi.advanceTimersByTimeAsync(0);
    expect(받은빌드이름(자료)).toBe('1.4.0-57');
    서버가({ app: 'https://qa.test/api/builds/2/apk?exp=3&sig=new', buildNo: '1.4.0-58' });
    await vi.advanceTimersByTimeAsync(30 * 60_000);
    expect(받은빌드이름(자료)).toBe('1.4.0-57');
    끄기();

    서버가({ screen: null, reason: null });
    await 앱화면받기(서버, 7, 자료);
    expect(받은빌드이름(자료)).toBeUndefined();

    서버가({ app: 'https://builds/qa.apk', buildNo: '1.4.0-58' });
    const 끄기2 = 앱링크갈기(서버, 7, 자료, { 글: 'x', 탐색: { ...탐색, app: 'https://builds/qa.apk' } });
    await vi.advanceTimersByTimeAsync(0);
    expect(받은빌드이름(자료)).toBeUndefined();
    끄기2();
  });

  it('대신 PAT 는 3시간이라 app-link 가 준 팜 토큰을 토큰 파일에 갈아 끼우고 가릴 목록에 넣는다 — 링크를 못 받아도 토큰은 바꾼다', async () => {
    vi.useFakeTimers();
    서버가({ screen: null, reason: null, appium: { ...탐색, token: 'pat_first_0001' } });
    await 앱화면받기(서버, 7, 자료);
    expect(readFileSync(팜토큰파일(자료), 'utf8')).toBe('pat_first_0001');

    서버가({ app: null, token: 'pat_second_002' });
    const 끄기 = 앱링크갈기(서버, 7, 자료, { 글: 'x', 탐색: { ...탐색, token: 'pat_first_0001' } });
    await vi.advanceTimersByTimeAsync(0);
    expect(readFileSync(팜토큰파일(자료), 'utf8')).toBe('pat_second_002');
    expect(readFileSync(앱링크파일(자료), 'utf8')).toBe(탐색.app);
    expect([...받은팜토큰]).toEqual(expect.arrayContaining(['pat_first_0001', 'pat_second_002']));

    서버가({ app: 'https://qa.test/api/builds/1/apk?exp=9&sig=new' });
    await vi.advanceTimersByTimeAsync(30 * 60_000);
    expect(readFileSync(팜토큰파일(자료), 'utf8')).toBe('pat_second_002');
    끄기();
  });

  it('자식의 node 는 뜰 때 토큰 파일을 PLATFORM_APPIUM_TOKEN 에 얹는다 — 파일이 없으면 시작 때 환경값 그대로다', () => {
    const 앱 = { 글: 'x', 탐색: { ...탐색, token: 'pat_start_0001' } };
    const 환경 = { ...process.env, ...탐색환경(앱, 자료, '--max-old-space-size=512') };
    const 읽기 = () => execFileSync(process.execPath, ['-e', 'process.stdout.write(process.env.PLATFORM_APPIUM_TOKEN ?? "")'], { env: 환경, encoding: 'utf8' });

    expect(환경.NODE_OPTIONS).toMatch(/^--max-old-space-size=512 --import=file:\/\/.+\/authoring-farm-token\.mjs$/);
    expect(읽기()).toBe('pat_start_0001');
    writeFileSync(팜토큰파일(자료), 'pat_fresh_0002\n');
    expect(읽기()).toBe('pat_fresh_0002');
  });

  it('탐색이 없으면(앱 · 팜 없음) 부르지 않는다', async () => {
    vi.useFakeTimers();
    const 부름 = 서버가({ app: 'x' });
    앱링크갈기(서버, 7, 자료, { 글: 'x' })();
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(부름).not.toHaveBeenCalled();
  });
});

describe('눌러 가며 읽기 — 탐색 주소 · 폰 놓기 (도메인/작성 §3.6 「앱 화면」 「눌러 가며 읽기」)', () => {
  const 탐색 = { url: 'http://host.docker.internal:4723/wd/hub', app: 'http://files/app.apk' };

  it('서버가 준 팜 주소 · 앱 파일을 붙이고, 첫 화면을 못 읽었어도 붙인다', async () => {
    서버가({ screen: '화면 1x1 · 요소 0개', reason: null, appium: 탐색 });
    expect(await 앱화면받기(서버, 7, 자료)).toEqual({ 글: 앱화면파일(자료), 탐색 });

    서버가({ screen: null, reason: '디바이스 팜에 빈 폰이 없습니다', appium: 탐색 });
    expect(await 앱화면받기(서버, 7, 자료)).toEqual({ 못읽음: '디바이스 팜에 빈 폰이 없습니다', 탐색 });
  });

  it('옛 서버(칸 없음) · 팜 없음(null)이면 탐색이 없고 환경값도 없다', async () => {
    서버가({ screen: '화면 1x1 · 요소 0개', reason: null });
    const 옛것 = await 앱화면받기(서버, 7, 자료);
    서버가({ screen: null, reason: '디바이스 팜(DEVICE_FARM_URL)이 연결되어 있지 않다', appium: null });
    const 팜없음 = await 앱화면받기(서버, 7, 자료);

    expect(옛것).toEqual({ 글: 앱화면파일(자료) });
    expect(팜없음).toEqual({ 못읽음: '디바이스 팜(DEVICE_FARM_URL)이 연결되어 있지 않다' });
    expect(탐색환경(옛것, 자료)).toEqual({});
    expect(탐색환경(undefined, 자료)).toEqual({});
  });

  it('환경값은 appium-cli 가 읽는 이름이다 — 폰 번호는 안 주고 갈아 끼울 링크 파일 자리를 준다', () => {
    expect(탐색환경({ 글: 'x', 탐색 }, 자료)).toEqual({ PLATFORM_APPIUM_URL: 탐색.url, PLATFORM_APP: 탐색.app, AUTHORING_APP_FILE: 앱링크파일(자료) });
  });

  it('요청한 사람 · 용도는 appium-cli · control-cli 와 같이 쓰는 이름으로 넘긴다 — 이름이 없으면 용도만', () => {
    expect(요청표시환경('김QA')).toEqual({ PLATFORM_APPIUM_PURPOSE: 'authoring', PLATFORM_APPIUM_REQUESTED_BY: '김QA' });
    expect(요청표시환경(undefined)).toEqual({ PLATFORM_APPIUM_PURPOSE: 'authoring' });
    expect(요청표시환경('')).toEqual({ PLATFORM_APPIUM_PURPOSE: 'authoring' });
    // VISION 이 400 으로 막는 이름은 넘기지 않고, 긴 이름은 40자로 자른다 — CLI 가 다듬지 않아도 사용 시작이 실패하지 않게
    expect(요청표시환경('김​QA')).toEqual({ PLATFORM_APPIUM_PURPOSE: 'authoring' });
    expect(요청표시환경(` ${'가'.repeat(45)} `).PLATFORM_APPIUM_REQUESTED_BY).toBe('가'.repeat(40));
  });

  it('서버가 준 팜 토큰을 탐색에 담아 자식의 PLATFORM_APPIUM_TOKEN 으로 넘긴다 — 빈 값은 안 담는다', async () => {
    서버가({ screen: null, reason: '디바이스 팜에 빈 폰이 없습니다', game: { ...탐색, token: 'pat_dlg' } });
    const 게임 = await 게임화면받기(서버, 7, 자료);
    서버가({ screen: null, reason: '디바이스 팜에 빈 폰이 없습니다', appium: { ...탐색, token: '' } });
    const 빈것 = await 앱화면받기(서버, 7, 자료);

    expect(게임).toEqual({ 못읽음: '디바이스 팜에 빈 폰이 없습니다', 탐색: { ...탐색, token: 'pat_dlg' }, 게임: true });
    expect(탐색환경(게임, 자료, '')).toEqual({
      PLATFORM_APPIUM_URL: 탐색.url, PLATFORM_APP: 탐색.app, AUTHORING_APP_FILE: 앱링크파일(자료), PLATFORM_APPIUM_TOKEN: 'pat_dlg',
      AUTHORING_FARM_TOKEN_FILE: 팜토큰파일(자료), NODE_OPTIONS: expect.stringMatching(/^--import=file:\/\/.+\/authoring-farm-token\.mjs$/),
    });
    expect(빈것).toEqual({ 못읽음: '디바이스 팜에 빈 폰이 없습니다', 탐색 });
    expect(탐색환경(빈것, 자료)).not.toHaveProperty('PLATFORM_APPIUM_TOKEN');
    expect(탐색환경(빈것, 자료)).not.toHaveProperty('NODE_OPTIONS');
  });

  it('AI 가 잡은 폰이 작업 폴더에 남아 있으면 팜에서 놓는다', async () => {
    mkdirSync(join(자료, '.appium-cli'));
    writeFileSync(join(자료, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    const 부름 = vi.fn(async (_주소: string, _설정: RequestInit) => new Response('{"released":true}', { status: 200 }));

    await 잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch);

    expect(부름).toHaveBeenCalledOnce();
    expect(부름.mock.calls[0]?.[0]).toBe('http://host.docker.internal:4723/api/devices/R3CR10TCVCD/hold');
    expect(부름.mock.calls[0]?.[1].method).toBe('DELETE');
  });

  it('폰 돌려 보기가 더 잡아 둔 폰(held-<번호>)도 놓는다 — 그 명령이 도중에 죽으면 남는다', async () => {
    mkdirSync(join(자료, '.appium-cli'));
    writeFileSync(join(자료, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    writeFileSync(join(자료, '.appium-cli', 'held-RF9R408GKRR'), 'RF9R408GKRR');
    writeFileSync(join(자료, '.appium-cli', 'probe.json'), '{}');
    const 부름 = vi.fn(async (_주소: string, _설정: RequestInit) => new Response('{"released":true}', { status: 200 }));

    await 잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch);

    expect(부름.mock.calls.map((c) => c[0]).sort()).toEqual(['http://host.docker.internal:4723/api/devices/R3CR10TCVCD/hold', 'http://host.docker.internal:4723/api/devices/RF9R408GKRR/hold']);
    expect(existsSync(join(자료, '.appium-cli', 'held-RF9R408GKRR'))).toBe(false);
  });

  it('PLATFORM_APPIUM_TOKEN 이 있으면 AI 와 같은 토큰으로 놓는다', async () => {
    mkdirSync(join(자료, '.appium-cli'));
    writeFileSync(join(자료, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    const 부름 = vi.fn(async (_주소: string, _설정: RequestInit) => new Response('{"released":true}', { status: 200 }));
    vi.stubEnv('PLATFORM_APPIUM_TOKEN', 'pat_abc');

    await 잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch);
    vi.unstubAllEnvs();

    expect(new Headers(부름.mock.calls[0]?.[1].headers).get('authorization')).toBe('Bearer pat_abc');
  });

  it('서버가 준 팜 토큰이 있으면 컨테이너 것 대신 그것으로 놓는다 — AI 가 그 토큰으로 잡았다', async () => {
    mkdirSync(join(자료, '.control-cli'));
    writeFileSync(join(자료, '.control-cli', 'held'), 'R3CR10TCVCD\n');
    const 부름 = vi.fn(async (_주소: string, _설정: RequestInit) => new Response('{"released":true}', { status: 200 }));
    vi.stubEnv('PLATFORM_APPIUM_TOKEN', 'pat_abc');

    await 잡은폰놓기(자료, { 글: 'x', 탐색: { ...탐색, token: 'pat_dlg' }, 게임: true }, 7, 부름 as unknown as typeof fetch);
    vi.unstubAllEnvs();

    expect(new Headers(부름.mock.calls[0]?.[1].headers).get('authorization')).toBe('Bearer pat_dlg');
  });

  it('갈아 끼운 토큰으로 놓는다 — 시작 때 것은 3시간 뒤 401 이다. 자식이 바꿔 둔 파일은 믿지 않는다', async () => {
    vi.useFakeTimers();
    const 앱 = { 글: 'x', 탐색: { ...탐색, token: 'pat_dlg' } };
    서버가({ app: 탐색.app, token: 'pat_fresh_0002' });
    const 끄기 = 앱링크갈기(서버, 7, 자료, 앱);
    await vi.advanceTimersByTimeAsync(0);
    끄기();
    vi.useRealTimers();
    mkdirSync(join(자료, '.appium-cli'));
    writeFileSync(join(자료, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
    writeFileSync(팜토큰파일(자료), 'pat_child_wrote\n');
    const 부름 = vi.fn(async (_주소: string, _설정: RequestInit) => new Response('{"released":true}', { status: 200 }));

    await 잡은폰놓기(자료, 앱, 7, 부름 as unknown as typeof fetch, Date.now(), 자료);

    expect(new Headers(부름.mock.calls[0]?.[1].headers).get('authorization')).toBe('Bearer pat_fresh_0002');
  });

  it('첫 화면 때 토큰을 못 받은 작성은 app-link 가 토큰을 줘도 갈아 끼우지 않는다 — 자식은 컨테이너 토큰으로 잡았다', async () => {
    vi.useFakeTimers();
    서버가({ app: 탐색.app, token: 'pat_late_00003' });
    const 끄기 = 앱링크갈기(서버, 8, 자료, { 글: 'x', 탐색 });
    await vi.advanceTimersByTimeAsync(0);
    끄기();
    expect(existsSync(팜토큰파일(자료))).toBe(false);
  });

  it('놓은 뒤 기록을 지운다 — 이어하기가 같은 폴더로 다시 끝나도 두 번 놓지 않는다', async () => {
    mkdirSync(join(자료, '.appium-cli'));
    writeFileSync(join(자료, '.appium-cli', 'held'), 'R3CR10TCVCD');
    const 부름 = vi.fn(async () => new Response('', { status: 200 }));

    await 잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch);
    await 잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch);

    expect(부름).toHaveBeenCalledOnce();
    expect(existsSync(join(자료, '.appium-cli', 'held'))).toBe(false);
  });

  it('30분 넘은 기록은 놓지 않는다 — 팜이 이미 풀었고 그 폰을 지금 다른 실행이 잡았을 수 있다', async () => {
    mkdirSync(join(자료, '.appium-cli'));
    writeFileSync(join(자료, '.appium-cli', 'held'), 'R3CR10TCVCD');
    const 부름 = vi.fn(async () => new Response('', { status: 200 }));

    await 잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch, Date.now() + 31 * 60_000);

    expect(부름).not.toHaveBeenCalled();
    expect(existsSync(join(자료, '.appium-cli', 'held'))).toBe(false);
  });

  it('기록이 링크이거나 폰 번호 형태가 아니면 읽은 것을 싣지 않는다 — 자식이 쓴 파일이다', async () => {
    const 비밀 = join(자료, 'secret');
    writeFileSync(비밀, 'AUTHORING_AGENT_TOKEN=abc');
    mkdirSync(join(자료, '.appium-cli'));
    symlinkSync(비밀, join(자료, '.appium-cli', 'held'));
    const 부름 = vi.fn(async () => new Response('', { status: 200 }));

    await 잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch);
    rmSync(join(자료, '.appium-cli', 'held'));
    writeFileSync(join(자료, '.appium-cli', 'held'), 'a/../../x?y');
    await 잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch);

    expect(부름).not.toHaveBeenCalled();
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('abc');
  });

  it('디바이스 번호 형태가 아닌 보통 파일 기록은 반납하지 않고 삭제한다. 이어하기가 같은 폴더를 쓴다', async () => {
    mkdirSync(join(자료, '.appium-cli'));
    writeFileSync(join(자료, '.appium-cli', 'held'), 'a/../../x?y');
    const 부름 = vi.fn(async () => new Response('', { status: 200 }));

    await 잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch);

    expect(부름).not.toHaveBeenCalled();
    expect(existsSync(join(자료, '.appium-cli', 'held'))).toBe(false);
  });

  it('팜이 실패 코드로 답하면 놓지 못했다고 적는다', async () => {
    mkdirSync(join(자료, '.appium-cli'));
    writeFileSync(join(자료, '.appium-cli', 'held'), 'R3CR10TCVCD');

    await 잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, vi.fn(async () => new Response('', { status: 500 })) as unknown as typeof fetch);

    expect(vi.mocked(console.error).mock.calls.at(-1)?.[0]).toContain('놓지 못했다: HTTP 500');
  });

  it('잡은 폰이 없거나 탐색이 없으면 팜을 부르지 않는다 · 팜에 못 닿아도 던지지 않는다', async () => {
    const 부름 = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });
    await 잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch);
    mkdirSync(join(자료, '.appium-cli'));
    writeFileSync(join(자료, '.appium-cli', 'held'), 'R3CR10TCVCD');
    await 잡은폰놓기(자료, { 글: 'x' }, 7, 부름 as unknown as typeof fetch);
    expect(부름).not.toHaveBeenCalled();

    await expect(잡은폰놓기(자료, { 글: 'x', 탐색 }, 7, 부름 as unknown as typeof fetch)).resolves.toBeUndefined();
    expect(부름).toHaveBeenCalledOnce();
  });
});

describe('줄프롬프트 — 앱 화면 절 (도메인/작성 §3.6 「앱 화면」)', () => {
  const 것 = { id: 1, kind: 'AUTHOR' as const, specText: '본문' };
  const 부르기 = (앱화면?: Parameters<typeof 줄프롬프트>[12]) =>
    줄프롬프트(것, 'MKT', [], undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, 앱화면);

  it('읽었으면 파일 경로와 지침 위치를 싣는다', () => {
    const 글 = 부르기({ 글: '/w/자료/app-screen.txt' });

    expect(글).toContain('--- 앱 화면 ---');
    expect(글).toContain('/w/자료/app-screen.txt');
    expect(글).toContain('.claude/skills/tpx-author/references/app.md');
    expect(글).toContain('기대값의 근거가 아니다');
  });

  it('못 읽었으면 이유를 싣고 짐작하지 말라고 한다', () => {
    const 글 = 부르기({ 못읽음: '디바이스 팜(DEVICE_FARM_URL)이 연결되어 있지 않다' });

    expect(글).toContain('폰 화면을 읽지 못했다(디바이스 팜(DEVICE_FARM_URL)이 연결되어 있지 않다)');
    expect(글).toContain('짐작해 쓰지 말고');
  });

  it('탐색이 있으면 appium-cli 로 눌러 가며 읽으라고 하고 놓는 때는 app.md 를 가리킨다 — Android 앱 작성은 release 하지 않는다', () => {
    const 탐색 = { url: 'http://farm:4723/wd/hub', app: 'http://files/app.apk' };

    expect(부르기({ 글: '/w/a.txt', 탐색 })).toContain('npx appium-cli');
    const 글 = 부르기({ 못읽음: '디바이스가 다른 실행에 쓰이는 중이다', 탐색 });
    expect(글).toContain('「폰은 언제 놓나」');
    expect(글).toContain('Android 앱 작성은 close 만 하고 release 하지 않는다');
    expect(글).not.toContain('폰을 잡았으면 끝에 꼭 close · release');
    expect(부르기({ 글: '/w/a.txt' })).not.toContain('appium-cli');
  });

  it('앱 문구 파일이 있으면 자리와 비교 지침을 싣는다 — 없으면 그 줄이 없다 (AUT-F4-09)', () => {
    expect(부르기({ 글: '/w/a.txt', 문구: '/w/app-strings.txt' })).toContain('prd.md 「앱 문구 비교」');
    expect(부르기({ 글: '/w/a.txt', 문구: '/w/app-strings.txt' })).toContain('`/w/app-strings.txt` 에 한 줄에 하나씩 있다');
    expect(부르기({ 글: '/w/a.txt' })).not.toContain('앱 문구 비교');
  });

  it('없으면 절이 없다 — 앱 없는 서비스의 프롬프트는 그대로다', () => {
    expect(부르기()).not.toContain('--- 앱 화면 ---');
  });
});

describe('게임화면받기 · 게임 폰 놓기 · 게임 화면 절 (도메인/게임 §7 「게임 첫 화면」)', () => {
  const 탐색 = { url: 'http://host.docker.internal:4723/wd/hub', app: 'https://builds/qa.apk' };

  it('게임 통로의 첫 화면을 game-screen.txt 로 받고 game 칸을 탐색으로 읽어 게임 표시를 단다', async () => {
    const 부름 = 서버가({ screen: '# 장면 Login · 화면 1080×2400\n- Button LoginButton [ref=e1]', reason: null, game: 탐색 });

    expect(await 게임화면받기(서버, 7, 자료)).toEqual({ 글: 게임화면파일(자료), 탐색, 게임: true });
    expect((부름.mock.calls[0] as unknown as [string])[0]).toBe('http://admin:3000/api/authoring/requests/7/game-screen');
    expect(readFileSync(게임화면파일(자료), 'utf8')).toContain('LoginButton');
  });

  it('통로를 못 불렀어도 게임 표시를 단 「못 읽음」을 돌려준다 — 게임 절 · 게임 지도 · 창 기록 올리기가 빠지지 않게', async () => {
    서버가({ error: 'X' }, 502);

    expect(await 게임화면받기(서버, 7, 자료)).toEqual({ 못읽음: '게임 화면 통로를 못 불렀다(서버 오류 · 시간 초과 — 에이전트 로그)', 게임: true });
  });

  it('게임은 control-cli 가 잡은 폰 기록(.control-cli/held)을 놓는다 — appium-cli 기록은 안 본다', async () => {
    mkdirSync(join(자료, '.control-cli'));
    writeFileSync(join(자료, '.control-cli', 'held'), 'R3CR10TCVCD');
    mkdirSync(join(자료, '.appium-cli'));
    writeFileSync(join(자료, '.appium-cli', 'held'), 'OTHER');
    const 부름 = vi.fn(async () => new Response('', { status: 200 }));

    await 잡은폰놓기(자료, { 글: 'x', 탐색, 게임: true }, 7, 부름 as unknown as typeof fetch);

    expect(부름.mock.calls.map((c) => (c as unknown as [string])[0])).toEqual(['http://host.docker.internal:4723/api/devices/R3CR10TCVCD/hold']);
    expect(existsSync(join(자료, '.appium-cli', 'held'))).toBe(true);
  });

  it('게임 화면 절은 game.md 와 저장본 · 지도 · 훑기 · 요소 자리를 싣고 앱 화면 절은 안 싣는다', () => {
    const 글 = 줄프롬프트(
      { id: 1, kind: 'AUTHOR' as const, specText: '본문' }, 'ASH', [], undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined,
      { 글: '/w/자료/game-screen.txt', 탐색, 게임: true }, '/w/자료',
    );

    expect(글).toContain('--- 게임 화면 ---');
    expect(글).not.toContain('--- 앱 화면 ---');
    expect(글).toContain('.claude/skills/tpx-author/references/game.md');
    expect(글).toContain('npx control-cli');
    for (const 자리 of ['/w/자료/game-kept/', '/w/자료/game-map.txt', '/w/자료/game-crawl/<이름>/', '/w/자료/game-elements.json']) expect(글).toContain(자리);
  });

  it('코드 저장소를 받았으면 게임 화면 절에 폴더와 맞춰 보기 지시를, 못 받았으면 못 읽은 자료 줄을 싣는다 · 없으면 둘 다 없다', () => {
    const 프롬프트 = (코드?: { 주소: string; 폴더: string } | { 주소: string; 까닭: string }) => 줄프롬프트(
      { id: 1, kind: 'AUTHOR' as const, specText: '본문' }, 'ASH', [], undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined,
      { 글: '/w/자료/game-screen.txt', 탐색, 게임: true, ...(코드 && { 코드: [코드] }) }, '/w/자료',
    );

    const 받음 = 프롬프트({ 주소: 'https://github.com/a/game', 폴더: '/w/자료/code/1-a__game' });
    expect(받음).toContain('`/w/자료/code/1-a__game` (https://github.com/a/game)');
    expect(받음).toContain('「가이드와 게임 코드 맞춰 보기」');
    expect(프롬프트({ 주소: 'https://gitlab.com/a/game', 까닭: 'github.com 주소가 아니라 받지 않았다' })).toContain('코드 저장소를 받지 못했다: https://gitlab.com/a/game — github.com 주소가 아니라 받지 않았다');
    expect(프롬프트()).not.toContain('코드 저장소');
  });

  it('PC 게임의 게임 화면 절은 PC 잡기 · zip 받기 · 지원 패드 값을 싣고 「게임 화면 못 읽음」을 시키지 않는다', () => {
    const 프롬프트 = (패드: string[]) => 줄프롬프트(
      { id: 1, kind: 'AUTHOR' as const, specText: '본문' }, 'ASH', [], undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined,
      { 못읽음: 'PC 게임은 작성 AI 가 PC 에서 읽는다', 탐색, 게임: true, PC: { 패드 } }, '/w/자료',
    );

    const 글 = 프롬프트(['ps5', 'xbox']);
    expect(글).toContain('hold --pc');
    expect(글).toContain('$AUTHORING_APP_FILE');
    expect(글).toContain("['windows-ps5', 'windows-xbox']");
    expect(글).not.toContain('게임 화면 못 읽음');
    expect(프롬프트([])).toContain('지원 패드가 없다');
  });

  it('PC 게임은 팜 주소 · zip 링크(탐색)가 없으면 서버가 준 이유로 멈추고, 모바일 게임 · 앱은 멈추지 않는다', () => {
    expect(PC게임못함({ 못읽음: 'Windows 빌드가 없다 — 올린 뒤 다시 작성한다', 게임: true, PC: { 패드: [] } })).toBe('PC 게임 작성을 시작하지 못한다 — Windows 빌드가 없다 — 올린 뒤 다시 작성한다');
    expect(PC게임못함({ 못읽음: 'PC 게임은 작성 AI 가 PC 에서 읽는다', 게임: true, PC: { 패드: [] } })).toBe('PC 게임 작성을 시작하지 못한다 — Device VISION 이 연결되어 있지 않아 PC 를 잡을 수 없다');
    expect(PC게임못함({ 못읽음: 'PC 게임은 작성 AI 가 PC 에서 읽는다', 탐색, 게임: true, PC: { 패드: ['ps5'] } })).toBeNull();
    expect(PC게임못함({ 못읽음: '대상 서버 줄에 게임 앱 파일 경로가 없다', 게임: true })).toBeNull();
    expect(PC게임못함(undefined)).toBeNull();
  });
});

describe('디바이스작성인가 — 받아들임 기준의 디바이스 실행 0건을 볼 작성', () => {
  it('서버가 탐색을 줬거나 게임 화면 통로를 못 불렀으면 디바이스 작성이고, Device VISION 이 없다는 이유만 왔으면 아니다', async () => {
    const 탐색 = { url: 'http://farm:4723', app: 'http://admin/app.apk' };
    expect(디바이스작성인가({ 글: '/x', 탐색 })).toBe(true);
    expect(디바이스작성인가({ 못읽음: '디바이스가 다른 실행에 쓰이는 중이다', 탐색 })).toBe(true);
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed');
    });
    expect(디바이스작성인가(await 게임화면받기(서버, 7, 자료))).toBe(true);
    expect(디바이스작성인가({ 못읽음: 'Device VISION(DEVICE_FARM_URL)이 연결되어 있지 않다', 게임: true })).toBe(false);
    expect(디바이스작성인가({ 못읽음: 'Device VISION(DEVICE_FARM_URL)이 연결되어 있지 않다' })).toBe(false);
    expect(디바이스작성인가(undefined)).toBe(false);
  });
});
