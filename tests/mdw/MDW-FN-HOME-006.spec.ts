import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-HOME-006',
  name: '시작하기를 건너뛴 뒤 [홈] 화면 진입 시 "당신의 홈 타임라인은 비어있습니다! 더 많은 사람을 팔로우하여 채워보세요." 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 홈.메뉴.그려질때까지();
    await verify('[메인] 메뉴가 노출된다', await 홈.메뉴.메인.isVisible(), true, { blocker: true });
  });

  await test.step('시작하기를 건너뛴 뒤 [홈] 화면 진입', async () => {
    await 홈.열기();
    const 떴다 = await 홈.빈홈안내.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"당신의 홈 타임라인은 비어있습니다! 더 많은 사람을 팔로우하여 채워보세요." 문구가 노출된다', 떴다, true);
  });
});
