import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { API, 계정번호 } from './helpers/api.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-HOME-002',
  name: '"팔로우할 만한 사람" 카드 [다시 보지 않기] 선택 후 [홈] 다시 진입 시 "팔로우할 만한 사람" 카드가 노출되지 않는다',
  precondition: ['신규 가입 계정 로그인 상태'],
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
    const 대상 = await 계정번호(page, 'daily_woo');
    await API(page, 'POST', `/api/v1/accounts/${대상}/follow`);
    await 홈.열기();
    await 홈.목록그려질때까지();
    const 있음 = await 홈.팔로우추천.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"팔로우할 만한 사람" 카드가 노출된다', 있음, true, { blocker: true });
  });

  await test.step('"팔로우할 만한 사람" 카드 [다시 보지 않기] 선택 후 [홈] 다시 진입', async () => {
    await 홈.다시보지않기선택();
    await 홈.열기();
    await 홈.목록그려질때까지();
    const 다시뜸 = await 홈.팔로우추천.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"팔로우할 만한 사람" 카드가 노출되지 않는다', 다시뜸, false);
  });
});
