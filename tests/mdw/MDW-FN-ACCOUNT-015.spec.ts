import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 틀린암호로그인시도 } from './helpers/account-window.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import { 인증이력화면 } from './pages/login-activities.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-015',
  name: '/settings/login_activities 진입 시 "실패한 로그인 시도" 줄이 표시된다',
  precondition: ['로그인을 한 번 틀린 일회용 · 암호 변경 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    changeId: z.string().describe('일회용 · 암호 변경 아이디').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
    changePassword: z.string().describe('일회용 · 암호 변경 비밀번호').optional().meta({ secret: true, account: '일회용 · 암호 변경' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 인증이력화면(page);

  await test.step('일회용 · 암호 변경 계정 로그인 한 번 틀리기', async () => {
    const 틀림 = await 틀린암호로그인시도(page, params.changeId, `${params.changePassword ?? ''}-wrong`);
    await verify('로그인이 실패한다', 틀림, true, { blocker: true });
  });

  await test.step('일회용 · 암호 변경 계정 로그인', async () => {
    await 화면으로로그인(page, params.changeId, params.changePassword);
  });

  await test.step('/settings/login_activities 진입', async () => {
    await 화면.열기();
    await verify('"실패한 로그인 시도" 줄이 표시된다', await 화면.줄('실패한 로그인 시도').isVisible(), true);
  });
});
