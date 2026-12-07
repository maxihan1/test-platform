// 윈도우 PC 항목의 앞뒤(끄기 → 켜기 → ping → 패드 · 끄기)를 가짜 VISION 서버로 검사한다

import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PC를끈다, PC를연다, 붙기 } from './pc.js';

type 받은 = { 길: string; 본문: Record<string, unknown>; 머리: string | undefined };

describe('윈도우 PC 항목', () => {
  let 서버: Server;
  let 받은것: 받은[];
  let 답: (길: string, 본문: Record<string, unknown>) => { code: number; value: unknown };
  let 주소: string;

  beforeEach(async () => {
    받은것 = [];
    답 = (길, 본문) => {
      if (길.endsWith('/ui-check')) return { code: 200, value: 본문.on === true ? { sessionId: 'uicheck-1' } : {} };
      if (길.endsWith('/stop')) return { code: 200, value: { stopped: false } };
      if (길.endsWith('/launch')) return { code: 200, value: { pid: 4321 } };
      if (본문.cmd === 'ping') return { code: 200, value: { ok: true, app: 'BossRoom', version: '0.12.0' } };
      if (본문.cmd === 'pad') return { code: 200, value: { ok: true, pad: { type: 'switch', layout: 'SwitchProControllerHID', buttons: { 'Pad.A': 'A' } }, devices: [] } };
      return { code: 200, value: { ok: true } };
    };
    서버 = createServer((req, res) => {
      let 글 = '';
      req.on('data', (c: Buffer) => (글 += c.toString()));
      req.on('end', () => {
        const 본문 = (글 === '' ? {} : JSON.parse(글)) as Record<string, unknown>;
        받은것.push({ 길: req.url ?? '', 본문, 머리: req.headers.authorization });
        const { code, value } = 답(req.url ?? '', 본문);
        res.writeHead(code, { 'Content-Type': 'application/json' }).end(JSON.stringify({ value }));
      });
    });
    await new Promise<void>((r) => 서버.listen(0, '127.0.0.1', r));
    주소 = `http://127.0.0.1:${(서버.address() as AddressInfo).port}/wd/hub`;
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await new Promise((r) => 서버.close(r));
  });

  const 환경 = (더: Record<string, string> = {}) => ({
    PLATFORM_ENGINE: 'GAME',
    PLATFORM_GAME_LINK: 'farm',
    PLATFORM_APPIUM_URL: 주소,
    PLATFORM_APPIUM_TOKEN: 'pat_x',
    PLATFORM_DEVICE_UDID: 'pc-pc1',
    PLATFORM_PC_GAME: 'BossRoom',
    PLATFORM_PAD: '',
    ...더,
  });
  const 차례 = () => 받은것.map((b) => (b.길.endsWith('/game') ? `game:${String(b.본문.cmd)}` : b.길));

  it('앞 게임을 끄고 켠 뒤 ping 에 답하면 패드를 한 번 정한다 — Appium 은 안 부른다', async () => {
    const { game, device } = await PC를연다(환경({ PLATFORM_PAD: 'switch' }));
    expect(차례()).toEqual(['/api/devices/pc-pc1/stop', '/api/devices/pc-pc1/launch', 'game:ping', 'game:pad']);
    expect(받은것[1]!.본문).toEqual({ game: 'BossRoom' });
    expect(받은것[3]!.본문).toEqual({ cmd: 'pad', type: 'switch' });
    expect(받은것.every((b) => b.머리 === 'Bearer pat_x')).toBe(true);
    expect(device).toEqual({ model: 'pc-pc1', osVersion: 'Windows', appVersion: null, appBuild: null });
    expect(await game.pad()).toEqual({ type: 'switch', buttons: { 'Pad.A': 'A' } });
    expect(받은것.at(-1)!.본문).toEqual({ cmd: 'pad' });
  });

  it('케이스 도중 restart 는 처음 열 때와 같은 차례로 끄고 켠 뒤 ping · 패드를 다시 한다', async () => {
    const { game } = await PC를연다(환경({ PLATFORM_PAD: 'switch' }));
    받은것 = [];
    await game.restart();
    expect(차례()).toEqual(['game:errors', '/api/devices/pc-pc1/stop', '/api/devices/pc-pc1/launch', 'game:ping', 'game:pad']);
    expect(받은것[2]!.본문).toEqual({ game: 'BossRoom' });
  });

  it('패드 없음이면 패드를 건드리지 않는다', async () => {
    await PC를연다(환경());
    expect(차례()).toEqual(['/api/devices/pc-pc1/stop', '/api/devices/pc-pc1/launch', 'game:ping']);
  });

  it('게임 이름이나 PC 번호가 없으면 VISION 을 부르기 전에 던진다', async () => {
    await expect(PC를연다(환경({ PLATFORM_PC_GAME: '' }))).rejects.toThrow('PLATFORM_PC_GAME');
    await expect(PC를연다(환경({ PLATFORM_DEVICE_UDID: '' }))).rejects.toThrow('PLATFORM_DEVICE_UDID');
    expect(받은것).toEqual([]);
  });

  it('켠 뒤 게임에 못 붙으면 켠 게임을 끄고 던진다', async () => {
    답 = (길) => (길.endsWith('/game') ? { code: 403, value: { message: '잡은 사람이 아닙니다' } } : 길.endsWith('/launch') ? { code: 200, value: { pid: 1 } } : { code: 200, value: { stopped: true } });
    await expect(PC를연다(환경())).rejects.toThrow('잡은 사람이 아닙니다');
    expect(차례()).toEqual(['/api/devices/pc-pc1/stop', '/api/devices/pc-pc1/launch', 'game:ping', '/api/devices/pc-pc1/stop']);
  });

  it('끄기가 실패해도 던지지 않는다 — 놓을 때 VISION 이 끈다', async () => {
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    답 = () => ({ code: 500, value: { message: '고장' } });
    await expect(PC를끈다(환경())).resolves.toBeUndefined();
    expect(오류).toHaveBeenCalledWith(expect.stringContaining('PC 게임을 끄지 못했다'));
  });

  describe('호환성 항목(PLATFORM_UI_CHECK=1)', () => {
    let 산출물: string;
    beforeEach(async () => {
      산출물 = await mkdtemp(join(tmpdir(), 'kit-pc-'));
      vi.stubEnv('PLATFORM_ARTIFACTS_DIR', 산출물);
    });
    afterEach(async () => {
      await rm(산출물, { recursive: true, force: true });
    });
    const 점검환경 = () => 환경({ PLATFORM_UI_CHECK: '1', PLATFORM_RUN_ID: '7', PLATFORM_HISTORY_ID: '91' });
    const 번호파일 = () => join(산출물, 'runs', '7', '91', 'appium-session-id');

    it('게임을 켜기 전에 점검을 켜고 받은 번호를 연결 번호 파일에 쓴다 — restart 는 다시 켜지 않는다', async () => {
      const { game } = await PC를연다(점검환경());
      expect(차례()).toEqual(['/api/devices/pc-pc1/ui-check', '/api/devices/pc-pc1/stop', '/api/devices/pc-pc1/launch', 'game:ping']);
      expect(받은것[0]!.본문).toEqual({ on: true });
      expect(await readFile(번호파일(), 'utf8')).toBe('uicheck-1\n');
      받은것 = [];
      await game.restart();
      expect(차례()).not.toContain('/api/devices/pc-pc1/ui-check');
    });

    it('게임 켜기가 실패해도 켠 점검을 끄고 던진다', async () => {
      const 원래 = 답;
      답 = (길, 본문) => (길.endsWith('/launch') ? { code: 500, value: { message: '켜지 못함' } } : 원래(길, 본문));
      await expect(PC를연다(점검환경())).rejects.toThrow('켜지 못함');
      expect(받은것.filter((b) => b.길.endsWith('/ui-check')).map((b) => b.본문)).toEqual([{ on: true }, { on: false }]);
    });

    it('끌 때 점검을 먼저 끝내고 게임을 끈다', async () => {
      await PC를끈다(점검환경());
      expect(차례()).toEqual(['/api/devices/pc-pc1/ui-check', '/api/devices/pc-pc1/stop']);
      expect(받은것[0]!.본문).toEqual({ on: false });
    });

    it('점검을 못 켜도 케이스는 실행하고 번호 파일을 쓰지 않는다', async () => {
      const 오류 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const 원래 = 답;
      답 = (길, 본문) => (길.endsWith('/ui-check') ? { code: 409, value: { message: '내가 사용 중인 디바이스가 아닙니다' } } : 원래(길, 본문));
      await expect(PC를연다(점검환경())).resolves.toBeDefined();
      expect(오류).toHaveBeenCalledWith(expect.stringContaining('PC 화면 UI 점검을 켜지 못했다'));
      await expect(readFile(번호파일(), 'utf8')).rejects.toThrow('ENOENT');
    });

    it('점검 끄기가 실패해도 게임은 끈다', async () => {
      const 오류 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const 원래 = 답;
      답 = (길, 본문) => (길.endsWith('/ui-check') ? { code: 500, value: { message: '고장' } } : 원래(길, 본문));
      await PC를끈다(점검환경());
      expect(차례()).toEqual(['/api/devices/pc-pc1/ui-check', '/api/devices/pc-pc1/stop']);
      expect(오류).toHaveBeenCalledWith(expect.stringContaining('PC 화면 UI 점검을 끄지 못했다'));
    });
  });

  describe('게임 성능 측정(PLATFORM_KEEP_GAME)', () => {
    const 원래붙기 = { ...붙기 };
    beforeEach(() => {
      Object.assign(붙기, { timeoutMs: 40, intervalMs: 5 });
    });
    afterEach(() => {
      Object.assign(붙기, 원래붙기);
    });
    // 켜기 전에는 ping 에 답하지 않는 게임
    const 꺼진게임 = () => {
      const 원래 = 답;
      let 켜짐 = false;
      답 = (길, 본문) => {
        if (길.endsWith('/launch')) 켜짐 = true;
        return 본문.cmd === 'ping' && !켜짐 ? { code: 500, value: { message: '게임이 꺼져 있습니다' } } : 원래(길, 본문);
      };
    };

    it('attach 면 살아 있는 게임에 끄지 않고 붙는다 — 켰을때 를 안 부른다', async () => {
      const 켰을때 = vi.fn();
      await PC를연다(환경({ PLATFORM_KEEP_GAME: 'attach' }), 켰을때);
      expect(차례()).toEqual(['game:ping', 'game:ping']);
      expect(켰을때).not.toHaveBeenCalled();
    });

    it('attach 인데 한도 안에 ping 답이 없으면 끄고 켠다 — 켰을때 를 부른다', async () => {
      꺼진게임();
      const 켰을때 = vi.fn();
      await PC를연다(환경({ PLATFORM_KEEP_GAME: 'attach' }), 켰을때);
      expect(차례().filter((c) => c !== 'game:ping')).toEqual(['/api/devices/pc-pc1/stop', '/api/devices/pc-pc1/launch']);
      expect(차례().at(-1)).toBe('game:ping');
      expect(켰을때).toHaveBeenCalledTimes(1);
    });

    it('attach 인데 VISION 이 ping 을 거절하면(4xx) 끄고 켜지 않고 던진다 — 켜도 같은 거절이다', async () => {
      const 원래 = 답;
      답 = (길, 본문) => (본문.cmd === 'ping' ? { code: 401, value: { message: '토큰이 만료됐습니다' } } : 원래(길, 본문));
      await expect(PC를연다(환경({ PLATFORM_KEEP_GAME: 'attach' }))).rejects.toThrow('토큰이 만료됐습니다');
      expect(차례()).toEqual(['game:ping']);
    });

    it('relaunch 면 살아 있는지 보지 않고 끄고 켠다', async () => {
      const 켰을때 = vi.fn();
      await PC를연다(환경({ PLATFORM_KEEP_GAME: 'relaunch' }), 켰을때);
      expect(차례()).toEqual(['/api/devices/pc-pc1/stop', '/api/devices/pc-pc1/launch', 'game:ping']);
      expect(켰을때).toHaveBeenCalledTimes(1);
    });

    it('케이스 도중 restart 도 켰을때 를 부른다', async () => {
      const 켰을때 = vi.fn();
      const { game } = await PC를연다(환경({ PLATFORM_KEEP_GAME: 'attach' }), 켰을때);
      await game.restart();
      expect(켰을때).toHaveBeenCalledTimes(1);
    });

    it('끝에 게임을 끄지 않는다 — 점검은 끈다', async () => {
      await PC를끈다(환경({ PLATFORM_KEEP_GAME: 'attach', PLATFORM_UI_CHECK: '1' }));
      expect(차례()).toEqual(['/api/devices/pc-pc1/ui-check']);
    });

    it('켠 뒤 게임에 못 붙어도 게임을 끄지 않고 던진다', async () => {
      답 = (길) => (길.endsWith('/game') ? { code: 403, value: { message: '잡은 사람이 아닙니다' } } : { code: 200, value: { pid: 1 } });
      await expect(PC를연다(환경({ PLATFORM_KEEP_GAME: 'relaunch' }))).rejects.toThrow('잡은 사람이 아닙니다');
      expect(차례()).toEqual(['/api/devices/pc-pc1/stop', '/api/devices/pc-pc1/launch', 'game:ping']);
    });
  });

  it('호환성 항목이 아니면 점검을 부르지 않는다', async () => {
    await PC를연다(환경());
    await PC를끈다(환경());
    expect(차례()).not.toContain('/api/devices/pc-pc1/ui-check');
  });
});
