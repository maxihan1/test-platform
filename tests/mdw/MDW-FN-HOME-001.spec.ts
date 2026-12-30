import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 관계바꾸기, 관계읽기 } from './helpers/profile-data.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-HOME-001',
  name: '[홈] 화면 진입 시 목록에 "팔로우할 만한 사람" 카드가 노출된다',
  precondition: ['4시간보다 오래된 글이 홈에 있는 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('신규 가입 계정으로 로그인 후 오래된 글이 있는 daily_woo 팔로우', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 관계바꾸기(page, 'daily_woo', 'follow');
    await verify('오래된 글이 있는 daily_woo 를 팔로우한 상태다', (await 관계읽기(page, 'daily_woo')).following, true, { blocker: true });
  });

  await test.step('[홈] 화면 진입', async () => {
    await 홈.열기();
    await 홈.목록그려질때까지();
    const 떴다 = await 홈.팔로우추천.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('목록에 "팔로우할 만한 사람" 카드가 노출된다', 떴다, true);
  });
});
