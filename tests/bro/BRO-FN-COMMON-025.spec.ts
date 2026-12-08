import { defineCase, test, verify } from '@platform/kit';
import type { Route } from '@playwright/test';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-025',
  name: '공지 화면 공지 목록 응답을 문구 "QA 목록 오류"와 함께 500 으로 모킹 후 진입 시 본문에 "QA 목록 오류" 오류 글이 노출되고 같은 글이 토스트로 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태', '공지 목록 응답 500 모킹'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('공지 목록 응답을 문구 "QA 목록 오류"와 함께 500 으로 모킹 후 공지 화면 진입', async () => {
    const 주소 = '**/api/ops/notices';
    const 실패 = async (route: Route): Promise<void> => {
      if (route.request().method() !== 'GET') return route.fallback();
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ code: 'INTERNAL', message: 'QA 목록 오류' }) });
    };
    await page.context().route(주소, 실패);
    try {
      await 화면.진입만();
      const 토스트 = await verify('"QA 목록 오류" 문구가 토스트로 노출된다', await 화면.알림.글('QA 목록 오류').waitFor({ timeout: 10_000 }).then(() => true, () => false), true);
      const 본문 = await verify('본문에 "QA 목록 오류" 오류 글이 노출된다', await 화면.오류글('QA 목록 오류').isVisible(), true);
      await verify('본문에 "QA 목록 오류" 오류 글이 노출되고 같은 글이 토스트로 노출된다', 본문 && 토스트, true);
    } finally {
      await page.context().unroute(주소, 실패);
    }
  });
});
