import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이용약관초안화면 } from './pages/terms-of-service-draft.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TOS-005',
  name: '[게시] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 이용 약관 초안 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이용약관초안화면(page);

  await test.step('이용 약관 [초안] 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[이용 약관] 입력칸이 노출된다', await 화면.약관칸.isVisible(), true, { blocker: true });
    await verify('[게시] 버튼이 노출된다', await 화면.게시버튼.isVisible(), true);
  });
});
