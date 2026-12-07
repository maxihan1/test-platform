import type { Page } from '@playwright/test';

import { 관리토큰받기 } from './admin-api.helper.js';

export async function 도메인차단번호들(page: Page, 도메인: string): Promise<string[]> {
  const 응답 = await page.request.get('/api/v1/admin/domain_blocks?limit=200', { headers: { Authorization: `Bearer ${await 관리토큰받기(page)}` } });
  if (!응답.ok()) throw new Error(`도메인 차단 목록 실패 — ${응답.status()} ${(await 응답.text()).slice(0, 200)}`);
  return ((await 응답.json()) as { id: string; domain: string }[]).filter((d) => d.domain === 도메인).map((d) => d.id);
}
