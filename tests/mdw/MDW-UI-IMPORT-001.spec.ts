import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 가져오기화면 } from './pages/imports.page.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-IMPORT-001',
  name: '"가져오기 유형"과 [병합] · [덮어쓰기] · [업로드]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 가져오기화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('/settings/imports 진입', async () => {
    await 화면.열기();
    const 유형 = await verify('"가져오기 유형"이 노출된다', await 화면.문구('가져오기 유형').isVisible(), true);
    const 병합 = await verify('[병합]이 노출된다', await 화면.병합.isVisible(), true);
    const 덮어쓰기 = await verify('[덮어쓰기]가 노출된다', await 화면.덮어쓰기.isVisible(), true);
    const 업로드 = await verify('[업로드]가 노출된다', await 화면.업로드.isVisible(), true);
    await verify('"가져오기 유형"과 [병합] · [덮어쓰기] · [업로드]가 노출된다', 유형 && 병합 && 덮어쓰기 && 업로드, true);
  });
});
