// 기기 성능 측정의 요청 칸 keepGame · appInstalled — 요청 칸 검사와 자식 환경값을 검사한다 (공통/3-공유계약 "성능 테스트 타입")

import { describe, expect, it } from 'vitest';

import { gameEnv } from './itemEnv.js';
import { executeRequest } from './schema.js';

const 요청 = { runId: 5, historyId: 12, platform: 'android', filePath: 'a.spec.ts', baseUrl: '', cases: [{ tcId: 'CAT-TP-033', params: {}, expected: {} }], timeoutMs: 10_000, udid: 'R3CR' };

describe('keepGame 요청 칸', () => {
  it('디바이스 게임 항목(engine GAME)에만 받고 attach · relaunch 밖의 값은 거절한다', () => {
    expect(executeRequest.safeParse({ ...요청, engine: 'GAME', keepGame: 'attach' }).success).toBe(true);
    expect(executeRequest.safeParse({ ...요청, engine: 'GAME', keepGame: 'relaunch' }).success).toBe(true);
    expect(executeRequest.safeParse({ ...요청, keepGame: 'attach' }).success).toBe(false);
    expect(executeRequest.safeParse({ ...요청, engine: 'GAME', keepGame: 'keep' }).success).toBe(false);
    expect(executeRequest.safeParse({ ...요청, platform: 'desktop', udid: undefined, engine: 'GAME', keepGame: 'attach' }).success).toBe(false);
  });
});

describe('PLATFORM_KEEP_GAME', () => {
  it('게임 항목이면 keepGame 을 넘기고, 없거나 게임 항목이 아니면 빈 값이다 — 셸의 값을 물려받지 않게', () => {
    expect(gameEnv({ platform: 'windows', engine: 'GAME', udid: 'pc-pc1', app: 'CatsGo', keepGame: 'attach' }).PLATFORM_KEEP_GAME).toBe('attach');
    expect(gameEnv({ platform: 'android', engine: 'GAME', udid: 'R3CR', keepGame: 'relaunch' }).PLATFORM_KEEP_GAME).toBe('relaunch');
    expect(gameEnv({ platform: 'android', engine: 'GAME', udid: 'R3CR' }).PLATFORM_KEEP_GAME).toBe('');
    expect(gameEnv({ platform: 'desktop', engine: 'GAME', keepGame: 'attach' }).PLATFORM_KEEP_GAME).toBe('');
  });
});

describe('appInstalled', () => {
  it('app 이 있는 android 항목에만 받고 PLATFORM_APP_INSTALLED 로 넘긴다 — 없으면 빈 값이다', () => {
    expect(executeRequest.safeParse({ ...요청, app: '/apps/a.apk', appInstalled: true }).success).toBe(true);
    expect(executeRequest.safeParse({ ...요청, appInstalled: true }).success).toBe(false);
    expect(executeRequest.safeParse({ ...요청, platform: 'windows', udid: 'pc-pc1', engine: 'GAME', app: 'CatsGo', appInstalled: true }).success).toBe(false);
    expect(gameEnv({ platform: 'android', udid: 'R3CR', app: '/apps/a.apk', appInstalled: true }).PLATFORM_APP_INSTALLED).toBe('1');
    expect(gameEnv({ platform: 'android', udid: 'R3CR', app: '/apps/a.apk' }).PLATFORM_APP_INSTALLED).toBe('');
  });
});
