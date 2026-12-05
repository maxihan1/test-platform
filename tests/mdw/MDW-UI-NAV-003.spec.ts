import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-003',
  name: '[더 보기] 메뉴에 [중재] · [관리] 항목이 노출된다',
  precondition: ['관리자 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('관리자 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.adminId, params.adminPassword);
    await 홈.열기();
    await verify('[홈] 화면 제목이 노출된다', await 홈.제목.isVisible(), true, { blocker: true });
  });

  await test.step('[더 보기] 메뉴 선택', async () => {
    await 홈.더보기열기();
    const 중재 = await verify('[중재] 항목이 노출된다', await 홈.더보기메뉴.항목('중재').isVisible(), true);
    const 관리 = await verify('[관리] 항목이 노출된다', await 홈.더보기메뉴.항목('관리').isVisible(), true);
    await verify('[더 보기] 메뉴에 [중재] · [관리] 항목이 노출된다', 중재 && 관리, true);
  });
});
