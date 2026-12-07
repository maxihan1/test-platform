import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-DASH-004',
  name: '[가입 후 월별 사용자 유지율] 표가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    await 화면.다그려질때까지();
    await verify('[가입 후 월별 사용자 유지율] 표가 노출된다', await 화면.유지율제목.isVisible(), true);
  });
});
