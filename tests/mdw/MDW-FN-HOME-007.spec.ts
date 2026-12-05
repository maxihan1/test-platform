import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 시작하기화면 } from './pages/start.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-HOME-007',
  name: '첫 로그인 후 [다음: 프로필 설정] 선택 시 [프로필 설정] 화면으로 이동한다',
  precondition: ['신규 가입 계정'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 시작 = new 시작하기화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 홈.메뉴.그려질때까지();
    await verify('[메인] 메뉴가 노출된다', await 홈.메뉴.메인.isVisible(), true, { blocker: true });
  });

  await test.step('첫 로그인 후 [다음: 프로필 설정] 선택', async () => {
    await 시작.열기();
    await 시작.다음프로필설정.click();
    const 떴다 = await 시작.프로필설정제목.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('[프로필 설정] 화면으로 이동한다', 떴다, true);
  });
});
