import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 내보내기화면 } from './pages/export.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-IMPORT-010',
  name: '내보내기 팔로우 [CSV] 선택 시 팔로우 목록 CSV 파일이 다운로드된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 내보내기화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('/settings/export 진입', async () => {
    await 화면.열기();
    await verify('"팔로우" 행이 노출된다', await 화면.행('팔로우').isVisible(), true, { blocker: true });
  });

  await test.step('내보내기 팔로우 [CSV] 선택', async () => {
    const 받은것 = await 화면.팔로우CSV받기();
    await verify('팔로우 목록 CSV 파일이 다운로드된다', 받은것.suggestedFilename().endsWith('.csv'), true);
  });
});
