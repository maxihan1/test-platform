import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-INVITE-002',
  name: '[사용 횟수 제한] 선택지 제한 없음 · 1 · 5 · 10 · 25 · 50 · 100회가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 초대화면(page);

  await test.step('초대 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[사용 횟수 제한] 선택 상자가 노출된다', await 화면.횟수.isVisible(), true, { blocker: true });
    await verify('[사용 횟수 제한] 선택지 제한 없음 · 1 · 5 · 10 · 25 · 50 · 100회가 노출된다', await 화면.선택지들(화면.횟수), '제한 없음, 1회, 5회, 10회, 25회, 50회, 100회');
  });
});
