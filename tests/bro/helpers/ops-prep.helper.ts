import type { Page } from '@playwright/test';

import { 공지지우기 } from './ops-api.helper.js';

export async function 표시로공지정리(page: Page, 표시: string): Promise<void> {
  const 답 = await page.request.get('/api/ops/notices');
  if (!답.ok()) throw new Error(`공지 목록 읽기 실패 — ${String(답.status())}`);
  const 목록 = (await 답.json()) as { id: number; title: string; body: string }[];
  for (const n of 목록.filter((x) => x.title.includes(표시) || x.body.includes(표시))) await 공지지우기(page, n.id);
}

export async function 제재기다려걸기(page: Page, 계정: number, 종류: 'SUSPEND' | 'CHAT_MUTE', 사유: string, 끝: string | null = null): Promise<number> {
  const 마감 = Date.now() + 20_000;
  for (;;) {
    const 답 = await page.request.post(`/api/ops/users/${String(계정)}/sanctions`, { data: { type: 종류, reason: 사유, endsAt: 끝 } });
    if (답.ok()) return ((await 답.json()) as { id: number }).id;
    if (답.status() !== 409 || Date.now() > 마감) throw new Error(`제재 걸기 ${종류} 실패 — ${String(답.status())} ${(await 답.text()).slice(0, 200)}`);
    await new Promise((r) => setTimeout(r, 500));
  }
}
