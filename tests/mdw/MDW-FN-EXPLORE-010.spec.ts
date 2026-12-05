import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 외관설정화면 } from './pages/discover-settings.page.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EXPLORE-010',
  name: '[홈] 화면 진입 시 오른쪽 메뉴에 [유행 중] 메뉴가 노출된다',
  precondition: ['오늘의 유행 보이기를 끈 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 외관 = new 외관설정화면(page);
  const 홈 = new 홈화면(page);

  await test.step('신규 가입 계정으로 로그인 후 [오늘의 유행 보이기] 끄기', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 외관.열기();
    await 외관.오늘의유행.uncheck();
    await 외관.저장하기();
    const 저장됨 = await 외관.설정.알림띠.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('설정 저장 안내가 노출된다', 저장됨, true, { blocker: true });
  });

  await test.step('[홈] 화면 진입', async () => {
    await 홈.열기();
    await verify('오른쪽 메뉴에 [유행 중] 메뉴가 노출된다', await 홈.메뉴.메뉴('유행 중').isVisible(), true);
  });
});
