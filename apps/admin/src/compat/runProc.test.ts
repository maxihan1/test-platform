// 호환성 실행의 디바이스 연결 칸(연결칸)이 항목 종류마다 어드민 키 · 엔진을 싣는지 본다. 모바일 웹은 Chrome 을 켠 뒤 싣는다 (LEFT-F1-16 의 22)

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { 실행재료 } from './runEngine.js';
import { 연결칸 } from './runProc.js';

const 키 = { header: 'X-Admin-Key', value: 'k-compat-1' };
const 재료 = (serviceKind: string): 실행재료 =>
  ({ runId: 1, 팜: 'http://farm.test', 토큰: 'pat_x', app: '/apps/demo.apk', serviceKind, adminKey: 키 }) as unknown as 실행재료;

afterEach(() => vi.unstubAllGlobals());

describe('연결칸', () => {
  it('모바일 웹은 Chrome 을 켠 연결 주소와 어드민 키를 싣고 엔진은 싣지 않는다', async () => {
    const 부름 = vi.fn(async () => new Response(JSON.stringify({ value: { cdpUrl: 'ws://farm.test/cdp/1', sessionId: 's-1' } }), { status: 200 }));
    vi.stubGlobal('fetch', 부름);
    const r = await 연결칸(재료('WEB'), 'mobile', 'FA1');
    expect(부름).toHaveBeenCalledWith('http://farm.test/api/devices/FA1/chrome', expect.objectContaining({ method: 'POST' }));
    expect(r).toEqual({ 칸: { cdpUrl: 'ws://farm.test/cdp/1', adminKey: 키 }, Chrome세션: 's-1' });
  });

  it('모바일 웹에서 Chrome 을 못 켜면 키를 싣지 않고 이유만 돌려준다', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ value: { message: '디바이스 없음' } }), { status: 404 })));
    expect(await 연결칸(재료('WEB'), 'mobile', 'FA1')).toEqual({ 까닭: 'Device VISION 이 디바이스 Chrome 을 켜지 못했습니다: 디바이스 없음' });
  });

  it('android 앱 항목은 점검 · 앱 · 어드민 키를 싣는다', async () => {
    expect(await 연결칸(재료('APP'), 'android', 'FA1')).toEqual({ 칸: { uiCheck: true, app: '/apps/demo.apk', adminKey: 키 }, Chrome세션: undefined });
  });

  it('PC 게임 windows 항목도 점검을 켜고 상태마다 설치한 게임 이름 · 엔진 GAME 을 싣는다 — Chrome 은 켜지 않는다', async () => {
    const 부름 = vi.fn();
    vi.stubGlobal('fetch', 부름);
    const 재 = { ...재료('GAME'), app: 'CatsGo.exe' } as 실행재료;
    expect(await 연결칸(재, 'windows', 'pc-pc1')).toEqual({ 칸: { uiCheck: true, app: 'CatsGo.exe', engine: 'GAME', adminKey: 키 }, Chrome세션: undefined });
    expect(부름).not.toHaveBeenCalled();
  });

  it('게임 android 항목은 엔진 GAME 과 어드민 키를 같이 싣는다', async () => {
    expect(await 연결칸(재료('GAME'), 'android', 'FA1')).toEqual({ 칸: { uiCheck: true, app: '/apps/demo.apk', engine: 'GAME', adminKey: 키 }, Chrome세션: undefined });
  });

  it('빌드를 업로드한 줄의 android 항목은 app_path 대신 그 빌드의 서명 주소를 요청마다 싣고, 주소를 못 만들면 이유를 돌려준다', async () => {
    vi.stubEnv('SESSION_SECRET', 'xcr-secret');
    vi.stubEnv('PLATFORM_PUBLIC_URL', 'http://hub.test');
    try {
      const 재 = { ...재료('APP'), app: '/Users/old/mastodon.apk', 빌드: { id: 72, buildNo: '72', hasFile: true, appUrl: null } } as 실행재료;
      const r = await 연결칸(재, 'android', 'FA1');
      expect('칸' in r && r.칸.app).toMatch(/^http:\/\/hub\.test\/api\/builds\/72\/apk\?exp=\d+&sig=/);
      vi.stubEnv('PLATFORM_PUBLIC_URL', '');
      expect(await 연결칸(재, 'android', 'FA1')).toEqual({ 까닭: '빌드 72 를 받을 주소를 못 만들었다 — PLATFORM_PUBLIC_URL 을 채운다' });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
