import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 공개프로필설정화면 } from './pages/profile-settings.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-SIGNUP-003',
  name: '사용자명을 바꾸는 입력칸이 노출되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공개프로필설정화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
  });

  await test.step('[프로필 편집] 화면 진입', async () => {
    await 화면.열기();
    await verify('[프로필 편집] 화면이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    await verify('사용자명을 바꾸는 입력칸이 노출되지 않는다', await 화면.사용자명칸.isVisible(), false);
  });
});
