// 요청이 실은 앱 파일 경로가 러너 환경값 PLATFORM_APP 보다 앞서 자식에게 가는지 본다 (러너 §5.2 「앱 실행」 · APP-F1-03)

import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { ExecuteRequest } from '@platform/kit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { execute } from './execute.js';
import { executeRequest } from './schema.js';

// playwright 대신 받은 환경값을 파일에 적는 셸을 띄운다 (execute.test.ts 와 같은 방식)
const 스크립트 = vi.hoisted(() => ({ 지금: 'exit 0' }));

vi.mock('node:child_process', async (원본) => {
  const 실제 = await 원본<typeof import('node:child_process')>();
  return {
    ...실제,
    spawn: (_cmd: string, _args: readonly string[], opts: import('node:child_process').SpawnOptions) =>
      실제.spawn('sh', ['-c', 스크립트.지금], opts),
  };
});

vi.mock('./appSession.js', () => ({ 앱연결을닫는다: vi.fn() }));

describe('execute 가 자식에게 넘기는 앱 파일', () => {
  let 폴더: string;
  let 옛값: string | undefined;

  beforeEach(() => {
    폴더 = mkdtempSync(join(tmpdir(), 'runner-app-'));
    옛값 = process.env.PLATFORM_APP;
    process.env.PLATFORM_APP = '/runner/env.apk';
    스크립트.지금 = `printf %s "$PLATFORM_APP" > '${join(폴더, 'app.txt')}'`;
  });

  afterEach(() => {
    if (옛값 === undefined) delete process.env.PLATFORM_APP;
    else process.env.PLATFORM_APP = 옛값;
    rmSync(폴더, { recursive: true, force: true });
  });

  const 요청 = (app?: string): ExecuteRequest => ({
    runId: 5,
    historyId: 9,
    platform: 'android',
    filePath: 'a.spec.ts',
    baseUrl: '',
    cases: [{ tcId: 'AND-001', params: {}, expected: {} }],
    timeoutMs: 10_000,
    ...(app !== undefined && { app }),
  });
  const 받은앱 = () => readFileSync(join(폴더, 'app.txt'), 'utf8');

  it('요청이 실으면 그 경로가 러너 환경값보다 앞선다', async () => {
    await execute(요청('/apk/qa.apk'), 'a.spec.ts');
    expect(받은앱()).toBe('/apk/qa.apk');
  });

  it('브라우저 항목은 요청이 실어도 덮지 않는다', async () => {
    await execute({ ...요청('/apk/qa.apk'), platform: 'desktop' }, 'a.spec.ts');
    expect(받은앱()).toBe('/runner/env.apk');
  });

  it('요청에 없으면 러너를 켤 때 준 PLATFORM_APP 그대로다', async () => {
    await execute(요청(), 'a.spec.ts');
    expect(받은앱()).toBe('/runner/env.apk');
  });
});

describe('execute 가 자식에게 넘기는 앞 빌드 (APP-F3-08)', () => {
  let 폴더: string;

  beforeEach(() => {
    폴더 = mkdtempSync(join(tmpdir(), 'runner-prev-'));
    process.env.PLATFORM_APP_PREVIOUS = '/runner/셸에-남은.apk';
    스크립트.지금 = `printf %s "\${PLATFORM_APP_PREVIOUS-없음}" > '${join(폴더, 'prev.txt')}'`;
  });

  afterEach(() => {
    delete process.env.PLATFORM_APP_PREVIOUS;
    rmSync(폴더, { recursive: true, force: true });
  });

  const 요청 = (platform: ExecuteRequest['platform'], previousApp?: string): ExecuteRequest => ({
    runId: 5, historyId: 15, platform, filePath: 'a.spec.ts', baseUrl: '', cases: [{ tcId: 'AND-001', params: {}, expected: {} }], timeoutMs: 10_000,
    ...(previousApp !== undefined && { previousApp }),
  });
  const 받은값 = () => readFileSync(join(폴더, 'prev.txt'), 'utf8');

  it('앱 항목이면 요청이 실은 앞 빌드를 넘긴다', async () => {
    await execute(요청('android', 'https://admin/api/builds/6/apk?exp=1&sig=s'), 'a.spec.ts');
    expect(받은값()).toBe('https://admin/api/builds/6/apk?exp=1&sig=s');
  });

  it('요청에 없거나 브라우저 항목이면 빼고 넘긴다 — 러너를 켠 셸의 값을 물려받지 않는다', async () => {
    await execute(요청('android'), 'a.spec.ts');
    expect(받은값()).toBe('없음');
    await execute(요청('desktop', '/apk/old.apk'), 'a.spec.ts');
    expect(받은값()).toBe('없음');
  });
});

describe('execute 가 자식에게 넘기는 폰 번호 (APP-F1-10)', () => {
  let 폴더: string;
  let 옛값: string | undefined;

  beforeEach(() => {
    폴더 = mkdtempSync(join(tmpdir(), 'runner-udid-'));
    옛값 = process.env.PLATFORM_DEVICE_UDID;
    process.env.PLATFORM_DEVICE_UDID = 'ENV-PHONE';
    스크립트.지금 = `printf %s "$PLATFORM_DEVICE_UDID" > '${join(폴더, 'udid.txt')}'`;
  });

  afterEach(() => {
    if (옛값 === undefined) delete process.env.PLATFORM_DEVICE_UDID;
    else process.env.PLATFORM_DEVICE_UDID = 옛값;
    rmSync(폴더, { recursive: true, force: true });
  });

  const 요청 = (platform: ExecuteRequest['platform'], udid?: string): ExecuteRequest => ({
    runId: 5, historyId: 11, platform, filePath: 'a.spec.ts', baseUrl: '', cases: [{ tcId: 'AND-001', params: {}, expected: {} }], timeoutMs: 10_000,
    ...(udid !== undefined && { udid }),
  });
  const 받은폰 = () => readFileSync(join(폴더, 'udid.txt'), 'utf8');

  it('admin 이 팜에서 잡은 폰이 러너 환경값보다 앞선다', async () => {
    await execute(요청('android', 'R3CR10TCVCD'), 'a.spec.ts');
    expect(받은폰()).toBe('R3CR10TCVCD');
  });

  it('요청에 없거나 브라우저 항목이면 러너 환경값 그대로다', async () => {
    await execute(요청('android'), 'a.spec.ts');
    expect(받은폰()).toBe('ENV-PHONE');
    await execute(요청('desktop', 'R3CR10TCVCD'), 'a.spec.ts');
    expect(받은폰()).toBe('ENV-PHONE');
  });
});

describe('execute 가 자식에게 넘기는 둘째 폰 번호 (MDV-F2-01)', () => {
  let 폴더: string;

  beforeEach(() => {
    폴더 = mkdtempSync(join(tmpdir(), 'runner-udid2-'));
    vi.stubEnv('PLATFORM_DEVICE_UDID2', 'SHELL-PHONE');
    스크립트.지금 = `printf %s "$PLATFORM_DEVICE_UDID2" > '${join(폴더, 'udid2.txt')}'`;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(폴더, { recursive: true, force: true });
  });

  const 요청 = (udid2?: string): ExecuteRequest => ({
    runId: 5, historyId: 12, platform: 'android', filePath: 'a.spec.ts', baseUrl: '', cases: [{ tcId: 'AND-001', params: {}, expected: {} }], timeoutMs: 10_000,
    udid: 'R3CR10TCVCD', ...(udid2 !== undefined && { udid2 }),
  });
  const 받은폰 = () => readFileSync(join(폴더, 'udid2.txt'), 'utf8');

  it('요청의 udid2 를 넘기고, 없으면 러너를 켠 셸의 값 대신 빈 값을 넘긴다', async () => {
    await execute(요청('R5CW20XYZ'), 'a.spec.ts');
    expect(받은폰()).toBe('R5CW20XYZ');
    await execute(요청(), 'a.spec.ts');
    expect(받은폰()).toBe('');
  });

  it('udid2 는 android 항목에만 오고 udid 와 달라야 한다 — 같은 폰에 연결 둘이 겹치면 뒤가 앞을 가로챈다', () => {
    expect(executeRequest.safeParse(요청('R5CW20XYZ')).success).toBe(true);
    expect(executeRequest.safeParse(요청('R3CR10TCVCD')).success).toBe(false);
    expect(executeRequest.safeParse({ ...요청('R5CW20XYZ'), platform: 'desktop' }).success).toBe(false);
  });

  it('keepGame 은 게임 항목(engine GAME)에만 받고 attach · relaunch 밖의 값은 거절한다', () => {
    expect(executeRequest.safeParse({ ...요청(), engine: 'GAME', keepGame: 'attach' }).success).toBe(true);
    expect(executeRequest.safeParse({ ...요청(), engine: 'GAME', keepGame: 'relaunch' }).success).toBe(true);
    expect(executeRequest.safeParse({ ...요청(), keepGame: 'attach' }).success).toBe(false);
    expect(executeRequest.safeParse({ ...요청(), engine: 'GAME', keepGame: 'keep' }).success).toBe(false);
  });
});

describe('execute 가 결과 줄의 기기 정보를 응답에 넘긴다 (APP-F1-05)', () => {
  it('device 를 그대로 싣는다', async () => {
    const 기기 = { model: 'SM-G996N', osVersion: '14', appVersion: '1.4.2' };
    const 줄 = `@@RESULT@@${JSON.stringify({ status: 'PASS', durationMs: 5, steps: [], device: 기기 })}`;
    스크립트.지금 = `printf '%s\\n' '${줄}'`;
    const 응답 = await execute(
      { runId: 5, historyId: 10, platform: 'android', filePath: 'a.spec.ts', baseUrl: '', cases: [{ tcId: 'AND-001', params: {}, expected: {} }], timeoutMs: 10_000 },
      'a.spec.ts',
    );
    expect(응답.device).toEqual(기기);
    expect('device2' in 응답).toBe(false);
  });

  it('멀티 디바이스 케이스의 둘째 폰 기기 정보는 device2 로 싣는다', async () => {
    const 첫째 = { model: 'SM-G996N', osVersion: '14', appVersion: '1.4.2' };
    const 둘째 = { model: 'SM-S911N', osVersion: '15', appVersion: '1.4.2' };
    const 줄 = `@@RESULT@@${JSON.stringify({ status: 'PASS', durationMs: 5, steps: [], device: 첫째, device2: 둘째 })}`;
    스크립트.지금 = `printf '%s\\n' '${줄}'`;
    const 응답 = await execute(
      { runId: 5, historyId: 10, platform: 'android', filePath: 'a.spec.ts', baseUrl: '', cases: [{ tcId: 'AND-001', params: {}, expected: {} }], timeoutMs: 10_000 },
      'a.spec.ts',
    );
    expect(응답).toMatchObject({ device: 첫째, device2: 둘째 });
  });
});

describe('execute 가 자식에게 넘기는 API 인증 (API-F1-04)', () => {
  let 폴더: string;
  let 옛값: string | undefined;

  beforeEach(() => {
    폴더 = mkdtempSync(join(tmpdir(), 'runner-auth-'));
    옛값 = process.env.PLATFORM_API_AUTHS;
    process.env.PLATFORM_API_AUTHS = '[{"name":"셸에 남은 것"}]';
    스크립트.지금 = `printf %s "$PLATFORM_API_AUTHS" > '${join(폴더, 'auth.txt')}'`;
  });

  afterEach(() => {
    if (옛값 === undefined) delete process.env.PLATFORM_API_AUTHS;
    else process.env.PLATFORM_API_AUTHS = 옛값;
    rmSync(폴더, { recursive: true, force: true });
  });

  const 요청 = (apiAuths?: ExecuteRequest['apiAuths']): ExecuteRequest => ({
    runId: 5, historyId: 12, platform: 'desktop', filePath: 'a.spec.ts', baseUrl: '', cases: [{ tcId: 'NTF-FN-001', params: {}, expected: {} }], timeoutMs: 10_000,
    ...(apiAuths !== undefined && { apiAuths }),
  });
  const 받은인증 = () => JSON.parse(readFileSync(join(폴더, 'auth.txt'), 'utf8')) as unknown;

  it('요청이 실은 인증을 JSON 으로 넘긴다', async () => {
    const 인증 = [{ name: '고객사 A', tokenUrl: '/v1/oauth/token', clientId: 'client-a', clientSecret: 'secret-a' }];
    await execute(요청(인증), 'a.spec.ts');
    expect(받은인증()).toEqual(인증);
  });

  it('요청에 없으면 빈 목록이다 — 러너를 켠 셸의 값을 물려받지 않는다', async () => {
    await execute(요청(), 'a.spec.ts');
    expect(받은인증()).toEqual([]);
  });
});

describe('execute 가 자식에게 넘기는 API 문서 버전 (API-F1-05)', () => {
  let 폴더: string;
  let 옛산출물: string | undefined;

  beforeEach(() => {
    폴더 = mkdtempSync(join(tmpdir(), 'runner-doc-'));
    옛산출물 = process.env.PLATFORM_ARTIFACTS_DIR;
    process.env.PLATFORM_ARTIFACTS_DIR = join(폴더, 'artifacts');
    // 자식이 도는 동안 파일이 있는지 · 무엇이 들었는지 남긴다
    스크립트.지금 = `printf %s "$PLATFORM_API_DOC_FILE" > '${join(폴더, 'path.txt')}'; [ -n "$PLATFORM_API_DOC_FILE" ] && cp "$PLATFORM_API_DOC_FILE" '${join(폴더, 'doc.json')}'; true`;
  });

  afterEach(() => {
    if (옛산출물 === undefined) delete process.env.PLATFORM_ARTIFACTS_DIR;
    else process.env.PLATFORM_ARTIFACTS_DIR = 옛산출물;
    rmSync(폴더, { recursive: true, force: true });
  });

  const 요청 = (apiDoc?: ExecuteRequest['apiDoc']): ExecuteRequest => ({
    runId: 5, historyId: 12, platform: 'desktop', filePath: 'a.spec.ts', baseUrl: '', cases: [{ tcId: 'NTF-FN-001', params: {}, expected: {} }], timeoutMs: 10_000,
    ...(apiDoc !== undefined && { apiDoc }),
  });

  it('판 원문을 항목 폴더의 파일로 써서 경로를 넘기고, 끝나면 지운다', async () => {
    const doc = { openapi: '3.1.0', paths: {} };
    await execute(요청({ version: 4, doc }), 'a.spec.ts');

    const 경로 = readFileSync(join(폴더, 'path.txt'), 'utf8');
    expect(경로.startsWith(join(폴더, 'artifacts', 'runs', '5', '12', 'api-doc-'))).toBe(true);
    expect(JSON.parse(readFileSync(join(폴더, 'doc.json'), 'utf8'))).toEqual(doc);
    expect(existsSync(경로)).toBe(false);
  });

  it('판이 없으면 빈 값이다 — 러너를 켠 셸의 값을 물려받지 않는다', async () => {
    process.env.PLATFORM_API_DOC_FILE = '/tmp/셸에-남은-것.json';
    try {
      await execute(요청(), 'a.spec.ts');
    } finally {
      delete process.env.PLATFORM_API_DOC_FILE;
    }
    expect(readFileSync(join(폴더, 'path.txt'), 'utf8')).toBe('');
  });
});

describe('execute 가 자식에게 넘기는 팜 AI 점검 켜기 (COMPAT-F1-03)', () => {
  let 폴더: string;
  let 옛값: string | undefined;

  beforeEach(() => {
    폴더 = mkdtempSync(join(tmpdir(), 'runner-uicheck-'));
    옛값 = process.env.PLATFORM_UI_CHECK;
    process.env.PLATFORM_UI_CHECK = '1';
    스크립트.지금 = `printf %s "$PLATFORM_UI_CHECK" > '${join(폴더, 'ui.txt')}'`;
  });

  afterEach(() => {
    if (옛값 === undefined) delete process.env.PLATFORM_UI_CHECK;
    else process.env.PLATFORM_UI_CHECK = 옛값;
    rmSync(폴더, { recursive: true, force: true });
  });

  const 요청 = (platform: ExecuteRequest['platform'], uiCheck?: true, runId = 5): ExecuteRequest => ({
    runId, historyId: 13, platform, filePath: 'a.spec.ts', baseUrl: '', cases: [{ tcId: 'AND-001', params: {}, expected: {} }], timeoutMs: 10_000,
    ...(uiCheck !== undefined && { uiCheck }),
  });
  const 받은값 = () => readFileSync(join(폴더, 'ui.txt'), 'utf8');

  it('호환성 앱 항목이면 켠다', async () => {
    await execute(요청('android', true), 'a.spec.ts');
    expect(받은값()).toBe('1');
  });

  it('호환성 윈도우 PC 항목이면 켠다 — kit 이 PC 점검 세션을 켠다', async () => {
    await execute(요청('windows', true), 'a.spec.ts');
    expect(받은값()).toBe('1');
  });

  it('요청에 없거나 브라우저 항목이면 비운다 — 러너를 켠 셸의 값을 물려받지 않는다', async () => {
    await execute(요청('android'), 'a.spec.ts');
    expect(받은값()).toBe('');
    await execute(요청('mobile', true), 'a.spec.ts');
    expect(받은값()).toBe('');
  });

  it('테스트 실행(runId 0)이면 켜지 않는다 — 결과를 안 받아 비전 사용량만 쓴다', async () => {
    await execute(요청('android', true, 0), 'a.spec.ts');
    expect(받은값()).toBe('');
  });
});

describe('execute 가 자식에게 넘기는 안정화 켜기 (STAB-F1-05)', () => {
  let 폴더: string;
  let 옛값: string | undefined;

  beforeEach(() => {
    폴더 = mkdtempSync(join(tmpdir(), 'runner-stability-'));
    옛값 = process.env.PLATFORM_STABILITY;
    process.env.PLATFORM_STABILITY = '1';
    스크립트.지금 = `printf %s "$PLATFORM_STABILITY" > '${join(폴더, 'stab.txt')}'`;
  });

  afterEach(() => {
    if (옛값 === undefined) delete process.env.PLATFORM_STABILITY;
    else process.env.PLATFORM_STABILITY = 옛값;
    rmSync(폴더, { recursive: true, force: true });
  });

  const 요청 = (platform: ExecuteRequest['platform'], stability?: true): ExecuteRequest => ({
    runId: 5, historyId: 14, platform, filePath: 'a.spec.ts', baseUrl: '', cases: [{ tcId: 'GAM-001', params: {}, expected: {} }], timeoutMs: 10_000,
    ...(stability !== undefined && { stability }),
  });
  const 받은값 = () => readFileSync(join(폴더, 'stab.txt'), 'utf8');

  it('정기 실행 앱 · 게임 항목이면 켠다', async () => {
    await execute(요청('android', true), 'a.spec.ts');
    expect(받은값()).toBe('1');
  });

  it('요청에 없거나 브라우저 항목이면 비운다 — 러너를 켠 셸의 값을 물려받지 않는다', async () => {
    await execute(요청('android'), 'a.spec.ts');
    expect(받은값()).toBe('');
    await execute(요청('desktop', true), 'a.spec.ts');
    expect(받은값()).toBe('');
  });
});
