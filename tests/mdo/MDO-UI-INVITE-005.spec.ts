import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-INVITE-005',
  name: '초대 생성 폼에 코멘트 입력칸이 노출되지 않는다',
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
    await verify('[초대 링크 생성하기] 버튼이 노출된다', await 화면.생성버튼.isVisible(), true, { blocker: true });
    await verify('초대 생성 폼에 코멘트 입력칸이 노출되지 않는다', await 화면.코멘트칸.isVisible(), false);
  });
});
