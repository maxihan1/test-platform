import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정이동화면 } from './pages/migration.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-MOVE-001',
  name: '"새 계정의 핸들" · "현재 암호 입력" · [팔로워 이동]이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정이동화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
  });

  await test.step('/settings/migration 진입', async () => {
    await 화면.열기();
    const 핸들 = await verify('"새 계정의 핸들"이 노출된다', await 화면.새핸들.isVisible(), true);
    const 암호 = await verify('"현재 암호 입력"이 노출된다', await 화면.현재암호.isVisible(), true);
    const 이동 = await verify('[팔로워 이동]이 노출된다', await 화면.팔로워이동.isVisible(), true);
    await verify('"새 계정의 핸들" · "현재 암호 입력" · [팔로워 이동]이 노출된다', 핸들 && 암호 && 이동, true);
  });
});
