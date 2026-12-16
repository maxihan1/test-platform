import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기 } from './helpers/ops-api.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-DASH-005',
  name: '대시보드 점검 꺼짐 상태로 진입 시 [점검] 카드에 "운영 중"과 "정상" 배지가 표시된다',
  platforms: ['desktop'],
  precondition: ['점검 꺼짐 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('점검 끄기', async () => {
    await 점검끄기(page);
  });
  await test.step('대시보드 진입', async () => {
    await 화면.열기();
    await verify('[점검] 카드가 노출된다', await 화면.카드('점검').first().isVisible(), true, { blocker: true });
    await verify('[점검] 카드에 "운영 중"과 "정상" 배지가 표시된다', await 화면.점검카드글(), '운영 중 정상');
  });
});
