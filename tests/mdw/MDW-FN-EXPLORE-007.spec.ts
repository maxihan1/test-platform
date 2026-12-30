import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 넓은화면 } from './helpers/page-setup.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 외관설정화면 } from './pages/discover-settings.page.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EXPLORE-007',
  name: '[오늘의 유행 보이기] 끄고 저장 후 [홈] 진입 시 메뉴 아래 "지금 유행 중" 해시태그 상자가 노출되지 않는다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 외관 = new 외관설정화면(page);
  const 홈 = new 홈화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 외관.열기();
    await verify('[오늘의 유행 보이기] 체크박스가 노출된다', await 외관.오늘의유행.isVisible(), true, { blocker: true });
  });

  await test.step('[오늘의 유행 보이기] 끄고 저장 후 [홈] 진입', async () => {
    await 외관.오늘의유행.uncheck();
    await 외관.저장하기();
    await 넓은화면(page);
    await 홈.열고유행응답기다리기();
    await verify('메뉴 아래 "지금 유행 중" 해시태그 상자가 노출되지 않는다', await 홈.유행상자.isVisible(), false);
  });
});
