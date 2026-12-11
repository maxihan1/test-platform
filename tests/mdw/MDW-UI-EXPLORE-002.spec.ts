import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 유행중화면 } from './pages/explore.page.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-EXPLORE-002',
  name: '글 상세 화면으로 이동한다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 유행중화면(page);
  const 상세 = new 글보기화면(page);

  await test.step('[유행 중] 화면 진입', async () => {
    await 한국어화면(page);
    await 유행글채우기(page, '[유행 글]');
    await 화면.열기();
    const 있음 = await 화면.글들.글('[유행 글]').답장.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('유행 글이 노출된다', 있음, true, { blocker: true });
  });

  await test.step('[유행 중] 화면 글 시각 링크 선택', async () => {
    await 화면.글들.글('[유행 글]').시각링크.click();
    await 상세.그려질때까지();
    await verify('글 상세 화면으로 이동한다', /^\/@[^/]+\/\d+$/.test(상세.주소경로()), true);
  });
});

async function 공개글원본(page: Page, 사용자명: string, 글자: string): Promise<Record<string, unknown> | null> {
  const 계정 = await page.request.get(`/api/v1/accounts/lookup?acct=${encodeURIComponent(사용자명)}`);
  if (!계정.ok()) throw new Error(`${사용자명} 계정을 못 찾았다: ${String(계정.status())}`);
  const 번호 = ((await 계정.json()) as { id: string }).id;
  const 응답 = await page.request.get(`/api/v1/accounts/${번호}/statuses?limit=40&exclude_replies=true`);
  if (!응답.ok()) throw new Error(`${사용자명} 글 목록을 못 받았다: ${String(응답.status())}`);
  const 글들 = (await 응답.json()) as Record<string, unknown>[];
  return 글들.find((g) => typeof g.content === 'string' && g.content.includes(글자)) ?? null;
}

async function 유행글채우기(page: Page, 글자: string): Promise<void> {
  const 글들: Record<string, unknown>[] = [];
  for (const 사용자명 of ['hana_photo', 'minjun_dev']) {
    const 글 = await 공개글원본(page, 사용자명, 글자);
    if (글) 글들.push(글);
  }
  if (글들.length === 0) throw new Error(`"${글자}" 이 든 시드 유행 글을 못 찾았다. 준비 단계를 본다`);
  await 응답바꾸기(page, (주소, 메서드) => 메서드 === 'GET' && 주소.pathname === '/api/v1/trends/statuses', { json: 글들 });
}
