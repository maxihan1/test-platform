// 에이전트의 준비 중계 — 비밀 경로로 온 요청만 토큰을 붙여 관리 서버 준비 통로로 넘긴다 (작성-환경.md "작성 중 실행 전 준비" · ARL-F5-01)

import { describe, expect, it } from 'vitest';

import { 준비중계열기 } from './authoring-prep-relay.js';

describe('준비 중계', () => {
  it('POST 와 DELETE <hold> 만 관리 서버로 넘기고 그 밖은 404 다', async () => {
    const 간것: { url: string; method: string; auth: string | null; body: string | null }[] = [];
    const 부르기 = (async (url: string, init?: RequestInit) => {
      간것.push({ url, method: init?.method ?? 'GET', auth: new Headers(init?.headers).get('authorization'), body: init?.body === undefined ? null : String(init.body) });
      return new Response(JSON.stringify({ state: 'READY', hold: 'h1' }), { status: 200 });
    }) as typeof fetch;
    const 중계 = await 준비중계열기({ 주소기지: 'http://admin.invalid', 토큰: 'tpa_secret' }, 16198, 부르기);
    try {
      expect(중계.주소).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/[0-9a-f-]{36}$/);
      const 답 = await fetch(중계.주소, { method: 'POST', body: JSON.stringify({ baseUrl: 'http://x' }) });
      expect(await 답.json()).toEqual({ state: 'READY', hold: 'h1' });
      await fetch(`${중계.주소}/h1`, { method: 'DELETE' });
      const 밖 = new URL(중계.주소).origin;
      expect((await fetch(`${밖}/다른경로`, { method: 'POST', body: '{}' })).status).toBe(404);
      expect((await fetch(`${중계.주소}/a/b`, { method: 'DELETE' })).status).toBe(404);
      expect(간것).toEqual([
        { url: 'http://admin.invalid/api/authoring/requests/16198/prep', method: 'POST', auth: 'Bearer tpa_secret', body: '{"baseUrl":"http://x"}' },
        { url: 'http://admin.invalid/api/authoring/requests/16198/prep/h1', method: 'DELETE', auth: 'Bearer tpa_secret', body: null },
      ]);
    } finally {
      await 중계.닫기();
    }
  });
});
