import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-ACCOUNT-001',
  name: '제목 "계정 설정"과 "계정이 완벽히 작동합니다.", [새로운 암호 입력] 힌트 "최소 8글자"가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정설정화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
  });

  await test.step('/auth/edit 화면 진입', async () => {
    await 화면.열기();
    const 제목 = await verify('제목 "계정 설정"이 노출된다', await 화면.제목.isVisible(), true);
    const 상태 = await verify('계정 상태 "계정이 완벽히 작동합니다."가 노출된다', await 화면.문구('계정이 완벽히 작동합니다.').isVisible(), true);
    const 힌트 = await verify('[새로운 암호 입력] 힌트 "최소 8글자"가 노출된다', await 화면.새암호힌트('최소 8글자').isVisible(), true);
    await verify('제목 "계정 설정"과 "계정이 완벽히 작동합니다.", [새로운 암호 입력] 힌트 "최소 8글자"가 노출된다', 제목 && 상태 && 힌트, true);
  });
});
