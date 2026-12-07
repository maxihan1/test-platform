import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 연합화면계정 } from './pages/instances-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-COMMON-004',
  name: '[도메인 허용] 버튼이 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 연합화면계정(page);

  await test.step('연합 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('연합 화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    await verify('[도메인 허용] 버튼이 노출되지 않는다', await 화면.도메인허용.isVisible(), false);
  });
});
