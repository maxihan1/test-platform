import { defineCase, test, verify } from '@platform/kit';
import type { Route } from '@playwright/test';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-NOTICE-006',
  name: '공지 화면 공지 목록 응답을 빈 목록으로 모킹 후 진입 시 "공지가 없습니다" 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태', '공지 목록 응답 빈 목록 모킹'],
  techniques: ['경계값 분석'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('공지 목록 응답을 빈 목록으로 모킹 후 공지 화면 진입', async () => {
    const 주소 = '**/api/ops/notices';
    const 빈목록 = async (route: Route): Promise<void> => {
      if (route.request().method() !== 'GET') return route.fallback();
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    };
    await page.context().route(주소, 빈목록);
    try {
      await 화면.진입만();
      const 떴다 = await 화면.빈글.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"공지가 없습니다" 문구가 노출된다', 떴다, true);
    } finally {
      await page.context().unroute(주소, 빈목록);
    }
  });
});
