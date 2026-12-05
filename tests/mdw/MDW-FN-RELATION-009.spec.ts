import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-009',
  name: '제한된 promo_lee 가 있는 상태에서 [실시간 피드] 진입 시 promo_lee 글이 표시되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 피드 = new 실시간피드화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('promo_lee 계정이 있다', (await 계정번호(page, 'promo_lee')).length > 0, true, { blocker: true });
  });

  await test.step('[실시간 피드] 진입', async () => {
    await 피드.열기();
    await verify('promo_lee 글이 표시되지 않는다', await 피드.글들.글('@promo_lee').상자.isVisible(), false);
  });
});
