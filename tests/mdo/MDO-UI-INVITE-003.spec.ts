import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-INVITE-003',
  name: '[만기] 선택지 영원히 · 30 분 · 1 시간 · 6 시간 · 12 시간 · 1 일 · 1 주가 노출된다',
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
    await verify('[만기] 선택 상자가 노출된다', await 화면.만기.isVisible(), true, { blocker: true });
    await verify('[만기] 선택지 영원히 · 30 분 · 1 시간 · 6 시간 · 12 시간 · 1 일 · 1 주가 노출된다', await 화면.선택지들(화면.만기), '영원히, 30 분, 1 시간, 6 시간, 12 시간, 1 일, 1 주');
  });
});
