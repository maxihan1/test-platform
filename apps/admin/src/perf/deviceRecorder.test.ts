// 내 컴퓨터 러너 기록기가 멈출 때 녹화 조각을 받아 오고 이름을 미는지 본다. DB 없이 임시 폴더와 가짜 러너만 쓴다

import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import Fastify, { type FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 서버팜토큰 } from '../execution/farmToken.js';
import { 로컬기록기, 이름밀기, 팜기록기 } from './deviceRecorder.js';

vi.mock('../execution/farmToken.js', () => ({ 서버팜토큰: vi.fn(async () => undefined) }));

let 뿌리: string;
let 가짜러너: FastifyInstance | null = null;

beforeEach(() => {
  뿌리 = mkdtempSync(join(tmpdir(), 'device-recorder-'));
  vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 뿌리);
});

afterEach(async () => {
  vi.mocked(서버팜토큰).mockReset().mockResolvedValue(undefined);
  await 가짜러너?.close();
  가짜러너 = null;
  vi.unstubAllEnvs();
  rmSync(뿌리, { recursive: true, force: true });
});

const 켜기 = { runId: 3, package: 'com.demo', intervalSec: 1, record: true, holdMinutes: 30, game: false };

function 부르기(멈춤답: unknown): typeof fetch {
  return vi.fn(async (url: string | URL | Request) =>
    String(url).endsWith('/stop') ? Response.json(멈춤답) : Response.json({ recId: 'r1' }, { status: 201 }),
  ) as unknown as typeof fetch;
}

describe('팜기록기 · 토큰', () => {
  async function 한바퀴(): Promise<(string | null)[]> {
    const 머리들: (string | null)[] = [];
    const 가짜 = vi.fn(async (url: string | URL | Request, 설정?: RequestInit) => {
      머리들.push(new Headers(설정?.headers).get('authorization'));
      const 글 = String(url);
      if (글.includes('/perf?since=')) return Response.json({ rows: [], launchMs: null });
      if (글.endsWith('/perf/files')) return Response.json({ files: [] });
      return Response.json({ value: { held: { until: 2, now: 1 } } });
    }) as unknown as typeof fetch;
    const rec = 팜기록기('R3CR', 가짜);
    await rec.켜기(켜기);
    await rec.새줄(0);
    await rec.늘리기();
    await rec.파일받기(join(뿌리, 'farm'), 0);
    await rec.놓기();
    return 머리들;
  }

  it('서버 계정 대신 PAT 가 없으면 DEVICE_FARM_TOKEN 으로 잡기 · 새 줄 · 늘리기 · 녹화 목록 · 놓기를 부른다', async () => {
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test/wd/hub');
    vi.stubEnv('DEVICE_FARM_TOKEN', 'pat_abc');
    expect(await 한바퀴()).toEqual(Array(5).fill('Bearer pat_abc'));
  });

  it('사용 시작 · 연장 · 반납에 같은 번호표를 싣는다. 같은 계정의 다른 일이 쓰는 디바이스는 VISION 이 반납을 거절한다 (러너 §5.2 "번호표")', async () => {
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test/wd/hub');
    const 번호표들: unknown[] = [];
    const 가짜 = vi.fn(async (url: string | URL | Request, 설정?: RequestInit) => {
      if (/\/hold(\/extend)?$/.test(String(url))) 번호표들.push((JSON.parse(String(설정?.body)) as { ticket?: unknown }).ticket);
      return Response.json({ value: { held: { until: 2, now: 1 } } });
    }) as unknown as typeof fetch;
    const rec = 팜기록기('R3CR', 가짜);
    await rec.켜기(켜기);
    await rec.늘리기();
    await rec.놓기();
    expect(번호표들).toHaveLength(3);
    expect(typeof 번호표들[0]).toBe('string');
    expect(new Set(번호표들).size).toBe(1);
  });

  it('서버 계정 대신 PAT 는 부를 때마다 다시 고른다 — 긴 측정에서 새 토큰을 싣고, 못 받으면 앞 토큰을 쓴다', async () => {
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test/wd/hub');
    vi.stubEnv('DEVICE_FARM_TOKEN', 'pat_abc');
    vi.mocked(서버팜토큰).mockResolvedValueOnce('pat_dlg1').mockResolvedValueOnce('pat_dlg1').mockResolvedValueOnce(undefined).mockResolvedValue('pat_dlg2');
    expect(await 한바퀴()).toEqual(['Bearer pat_dlg1', 'Bearer pat_dlg1', 'Bearer pat_dlg1', 'Bearer pat_dlg2', 'Bearer pat_dlg2']);
    expect(서버팜토큰).toHaveBeenCalledTimes(5);
  });

  it('케이스 요청에 실을 팜 토큰은 폰을 잡은 토큰이다 — 서버 계정 토큰을 못 받으면 앞 토큰, 처음부터 없으면 DEVICE_FARM_TOKEN', async () => {
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test/wd/hub');
    vi.stubEnv('DEVICE_FARM_TOKEN', 'pat_abc');
    const 가짜 = vi.fn(async () => Response.json({ value: { held: { until: 2, now: 1 } } })) as unknown as typeof fetch;
    vi.mocked(서버팜토큰).mockResolvedValueOnce('pat_dlg1').mockResolvedValue(undefined);
    const rec = 팜기록기('R3CR', 가짜);
    await rec.켜기(켜기);
    expect(await rec.팜토큰()).toBe('pat_dlg1');
    expect(await 팜기록기('R3CS', 가짜).팜토큰()).toBe('pat_abc');
    expect(await 로컬기록기('LC1', 'http://127.0.0.1:1', 부르기({})).팜토큰()).toBeUndefined();
  });
});

describe('팜기록기 · VISION 응답은 { value } 로 감싸져 온다', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('연장 뒤 할당 끝을 VISION 이 준 끝으로 본다 — 120분 할당을 111분에 연장하면 150분이다', async () => {
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test');
    const T0 = Date.UTC(2026, 11, 1);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(T0);
    let 끝 = T0 + 120 * 60_000;
    const 가짜 = vi.fn(async (url: string | URL | Request) => {
      if (String(url).endsWith('/hold/extend')) 끝 += 30 * 60_000;
      return Response.json({ value: { held: { until: 끝, now: Date.now() } } });
    }) as unknown as typeof fetch;
    const rec = 팜기록기('R3CR', 가짜);
    await rec.켜기({ ...켜기, holdMinutes: 120 });
    expect(rec.잡음끝()).toBe(T0 + 120 * 60_000);
    vi.setSystemTime(T0 + 111 * 60_000);
    await rec.늘리기();
    expect(rec.잡음끝()).toBe(T0 + 150 * 60_000);
  });

  it('연장 답에서 할당 끝을 못 읽으면 VISION 이 한 번에 더하는 30분만 더한다', async () => {
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test');
    const T0 = Date.UTC(2026, 11, 1);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(T0);
    const 가짜 = vi.fn(async (url: string | URL | Request) =>
      Response.json(String(url).endsWith('/hold/extend') ? { value: {} } : { value: { held: { until: T0 + 120 * 60_000, now: T0 } } }),
    ) as unknown as typeof fetch;
    const rec = 팜기록기('R3CR', 가짜);
    await rec.켜기({ ...켜기, holdMinutes: 120 });
    await rec.늘리기();
    expect(rec.잡음끝()).toBe(T0 + 150 * 60_000);
  });

  it('할당 거절 · 측정 거절이면 VISION 이 준 이유를 그대로 보인다', async () => {
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test');
    const 사용중 = 'R3CR: 이미 사용 중입니다(사용 계정 qahub-runner)';
    const 측정중 = '이 사용에 성능 측정이 이미 실행 중입니다. 반납한 뒤 다시 사용을 시작하세요';
    let 답 = Response.json({ value: { refused: 사용중 } }, { status: 409 });
    const 가짜 = vi.fn(async () => 답) as unknown as typeof fetch;
    await expect(팜기록기('R3CR', 가짜).켜기(켜기)).rejects.toThrow(`Device VISION 이 디바이스를 할당하지 않았습니다: ${사용중}`);
    답 = Response.json({ value: { error: 'invalid argument', message: 측정중, stacktrace: '' } }, { status: 409 });
    await expect(팜기록기('R3CR', 가짜).켜기(켜기)).rejects.toThrow(`Device VISION 이 디바이스를 할당하지 않았습니다: ${측정중}`);
  });
});

describe('측정 전 빌드 설치', () => {
  it('회사 저장소 주소 빌드는 받아 온 바이트를 그대로 설치하고, 설치가 거절되면 측정을 켜지 않고 VISION 이유를 보인다', async () => {
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test');
    const 부름: string[] = [];
    let 설치답 = Response.json({ value: { installed: true } });
    const 가짜 = vi.fn(async (url: string | URL | Request, 설정?: RequestInit) => {
      const 글 = String(url);
      if (글 === 'https://repo.test/app-72.apk') return new Response('APK72');
      if (글.endsWith('/install')) {
        부름.push(`install ${new Headers(설정?.headers).get('content-type') ?? ''} ${await new Response(설정?.body).text()}`);
        return 설치답;
      }
      부름.push(`hold ${'perf' in (JSON.parse(String(설정?.body)) as object) ? 'perf' : '-'}`);
      return Response.json({ value: { held: { until: 2, now: 1 } } });
    }) as unknown as typeof fetch;
    await 팜기록기('R3CR', 가짜).켜기({ ...켜기, apk: 'https://repo.test/app-72.apk' });
    expect(부름).toEqual(['hold -', 'install application/vnd.android.package-archive APK72', 'hold perf']);
    부름.length = 0;
    설치답 = Response.json({ value: { error: 'unknown error', message: 'INSTALL_FAILED_VERSION_DOWNGRADE' } }, { status: 422 });
    await expect(팜기록기('R3CS', 가짜).켜기({ ...켜기, apk: 'https://repo.test/app-72.apk' })).rejects.toThrow('Device VISION 이 빌드를 설치하지 않았습니다: INSTALL_FAILED_VERSION_DOWNGRADE');
    expect(부름).toEqual(['hold -', 'install application/vnd.android.package-archive APK72']);
  });
});

describe('PC · 게임 (PERF-F2-05)', () => {
  it('VISION Android 는 게임일 때만 사용 시작 perf 에 game: true 를 싣는다. 실행 시간을 SDK 첫 답까지로 재게 하려는 것이다', async () => {
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test');
    const 받은: unknown[] = [];
    const 가짜 = vi.fn(async (_url: string | URL | Request, 설정?: RequestInit) => {
      if (설정?.body !== undefined) 받은.push((JSON.parse(String(설정.body)) as { perf: unknown }).perf);
      return Response.json({ value: { held: { until: 2, now: 1 } } });
    }) as unknown as typeof fetch;
    await 팜기록기('R3CR', 가짜).켜기({ ...켜기, game: true });
    await 팜기록기('R3CS', 가짜).켜기(켜기);
    expect(받은).toEqual([
      { package: 'com.demo', intervalSec: 1, record: true, game: true },
      { package: 'com.demo', intervalSec: 1, record: true },
    ]);
  });

  it('VISION PC 는 잡기 perf 에 앱 이름을 싣지 않고, /perf 응답의 사양을 읽는다. 모양이 틀린 사양은 버린다', async () => {
    vi.stubEnv('DEVICE_FARM_URL', 'http://farm.test');
    const 받은: unknown[] = [];
    let 사양: unknown = { cpu: 'Intel i5', gpu: 'RTX 3060', resolution: '1920x1080' };
    const 가짜 = vi.fn(async (url: string | URL | Request, 설정?: RequestInit) => {
      if (설정?.body !== undefined) 받은.push(JSON.parse(String(설정.body)));
      return String(url).includes('/perf?since=') ? Response.json({ rows: [], launchMs: 54000, spec: 사양 }) : Response.json({ value: { held: { until: 2, now: 1 } } });
    }) as unknown as typeof fetch;
    const rec = 팜기록기('pc-pc1', 가짜);
    await rec.켜기({ ...켜기, package: '', game: true });
    expect(받은[0]).toEqual({ minutes: 30, exclusive: true, ticket: expect.any(String), perf: { intervalSec: 1, record: true } });
    expect(await rec.새줄(0)).toEqual({ rows: [], launchMs: 54000, spec: { cpu: 'Intel i5', gpu: 'RTX 3060', resolution: '1920x1080' } });
    사양 = { cpu: 'Intel i5' };
    expect((await rec.새줄(0)).spec).toBeNull();
  });

  it('내 컴퓨터 러너는 게임일 때만 시작 요청에 game: true 를 싣는다', async () => {
    const 받은: unknown[] = [];
    const 가짜 = vi.fn(async (_url: string | URL | Request, 설정?: RequestInit) => {
      받은.push(JSON.parse(String(설정?.body)));
      return Response.json({ recId: 'r1' }, { status: 201 });
    }) as unknown as typeof fetch;
    await 로컬기록기('LC1', 'http://127.0.0.1:1', 가짜).켜기({ ...켜기, game: true });
    await 로컬기록기('LC2', 'http://127.0.0.1:1', 가짜).켜기(켜기);
    expect(받은).toEqual([
      { runId: 3, serial: 'LC1', package: 'com.demo', intervalSec: 1, record: true, game: true },
      { runId: 3, serial: 'LC2', package: 'com.demo', intervalSec: 1, record: true },
    ]);
  });
});

describe('로컬기록기 · 놓기', () => {
  it('러너가 조각 이름을 안 줘도 이 볼륨에 있는 조각은 실행 기준 초로 민다', async () => {
    const 폴더 = join(뿌리, 'perf', '3', 'LC1');
    mkdirSync(폴더, { recursive: true });
    writeFileSync(join(폴더, 'rec-0.mp4'), 'mp4');
    const rec = 로컬기록기('LC1', 'http://127.0.0.1:1', 부르기({}));
    await rec.켜기(켜기);
    await rec.파일받기(폴더, 5);
    await rec.놓기();
    expect(readdirSync(폴더)).toEqual(['rec-5.mp4']);
  });

  it('터널로 이은 러너의 조각은 받아 와서 민다', async () => {
    const app = Fastify();
    app.get<{ Querystring: { path?: string } }>('/files', async (req, reply) =>
      req.query.path === 'perf/3/LC1/rec-0.mp4' ? reply.header('content-length', 3).send('mp4') : reply.code(404).send({}),
    );
    await app.listen({ port: 0, host: '127.0.0.1' });
    const addr = app.server.address();
    가짜러너 = app;
    const 주소 = `http://127.0.0.1:${typeof addr === 'object' && addr !== null ? addr.port : 0}`;
    vi.stubEnv('LOCAL_RUNNER_URL', 주소);
    vi.stubEnv('RUNNER_URL', 'http://127.0.0.1:1');

    const 폴더 = join(뿌리, 'perf', '3', 'LC1');
    const rec = 로컬기록기('LC1', 주소, 부르기({ files: ['rec-0.mp4', '../x.mp4'] }));
    await rec.켜기(켜기);
    await rec.파일받기(폴더, 5);
    await rec.놓기();
    expect(readdirSync(폴더)).toEqual(['rec-5.mp4']);
  });
});

describe('이름밀기', () => {
  it('폴더가 없으면 밀 것이 없다', async () => {
    await 이름밀기(join(뿌리, '없음'), 5);
    expect(existsSync(join(뿌리, '없음'))).toBe(false);
  });
});
