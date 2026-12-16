import type { Route } from '@playwright/test';
import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-067',
  name: '지급 · 회수 화면 지급 이력 응답을 1건 목록으로 모킹 후 진입 시 "아직 보낸 지급이 없습니다" 문구가 노출되지 않고 지급 이력 1건 표시된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  precondition: ['운영자 로그인 상태', '지급 이력 응답 1건 목록 모킹'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 조건 = (주소: URL): boolean => 주소.pathname === '/api/ops/grants';
  const 처리 = async (route: Route): Promise<void> => {
    if (route.request().method() !== 'GET') {
      await route.fallback();
      return;
    }
    await route.fulfill({
      json: {
        total: 1,
        items: [{ id: 999001, subject: '[QA] 모킹 지급', body: '', items: [{ itemName: '체력 물약', quantity: 1 }], currencyAmount: 0, reason: '[QA] 모킹', createdBy: params.loginId ?? '', createdAt: new Date().toISOString(), recalledAt: null, recalledBy: null, mails: [{ playerCharacterId: 3, characterName: 'qa_player2', mailMessageId: 1, status: 'SENT' }] }],
      },
    });
  };
  await test.step('지급 이력 응답을 1건 목록으로 모킹 후 지급 · 회수 화면 진입', async () => {
    await page.context().route(조건, 처리);
    try {
      await 화면.열기();
      const 문구 = await verify('"아직 보낸 지급이 없습니다" 문구가 노출되지 않는다', await 화면.이력없음.isVisible(), false);
      const 줄 = await verify('지급 이력 1건 표시된다', await 화면.이력줄들.count(), 1);
      await verify('"아직 보낸 지급이 없습니다" 문구가 노출되지 않고 지급 이력 1건 표시된다', 문구 && 줄, true);
    } finally {
      await page.context().unroute(조건, 처리);
    }
  });
});
