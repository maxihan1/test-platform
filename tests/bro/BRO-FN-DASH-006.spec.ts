import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 점검끄기, 점검설정 } from './helpers/ops-api.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-DASH-006',
  name: '대시보드 점검을 시작 · 끝 없이 켠 뒤 진입 시 [점검] 카드에 "점검 중"과 "로그인 막힘" 배지가 표시된다',
  platforms: ['desktop'],
  precondition: ['운영자 로그인 상태', '점검 꺼짐 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    카드글: z.string().describe('점검 카드 상태 글과 배지').default('점검 중 로그인 막힘'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.cleanup('점검 끄기', async () => {
    await 점검끄기(page);
  });
  await test.step('점검을 시작 · 끝 없이 켠 뒤 대시보드 진입', async () => {
    await 점검설정(page, { enabled: true, message: '[QA] 대시보드 점검 카드 확인' });
    await 화면.열기();
    await verify('[점검] 카드가 노출된다', await 화면.카드('점검').first().isVisible(), true, { blocker: true });
    await verify('[점검] 카드에 "점검 중"과 "로그인 막힘" 배지가 표시된다', await 화면.점검카드글(), expected.카드글);
  });
});
