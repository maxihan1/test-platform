import type { Page } from '@playwright/test';

import { 접근토큰 } from './api.helper.js';

export interface 받은응답 {
  상태: number;
  본문: unknown;
  글: string;
}

export async function API응답(page: Page, 메서드: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', 경로: string, 본문?: unknown): Promise<받은응답> {
  const 받음 = await page.request.fetch(경로, {
    method: 메서드,
    headers: { Authorization: `Bearer ${await 접근토큰(page)}`, 'Accept-Language': 'ko' },
    ...(본문 === undefined ? {} : { data: 본문 }),
  });
  const 글 = await 받음.text();
  let 해석: unknown = null;
  try {
    해석 = 글 === '' ? null : (JSON.parse(글) as unknown);
  } catch {
    해석 = null;
  }
  return { 상태: 받음.status(), 본문: 해석, 글 };
}
