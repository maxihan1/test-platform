import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIMIT-002',
  name: '[더 보기] 메뉴 선택 시 [중재] · [관리] 항목이 노출된다',
  precondition: ['관리자 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);

  await test.step('관리자 로그인', async () => {
    await 로그인하기(page, params.adminId, params.adminPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('[더 보기] 메뉴 선택', async () => {
    await 웹.더보기열기();
    const 중재 = await verify('[중재] 항목이 노출된다', await 웹.펼침.항목('중재').isVisible(), true);
    const 관리 = await verify('[관리] 항목이 노출된다', await 웹.펼침.항목('관리').isVisible(), true);
    await verify('[중재] · [관리] 항목이 노출된다', 중재 && 관리, true);
  });
});
