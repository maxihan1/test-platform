import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 인증이력화면 } from './pages/login-activities.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-016',
  name: '/settings/login_activities 진입 시 "인증 이력이 존재하지 않습니다" 문구가 노출된다',
  precondition: ['인증 이력이 없는 계정'],
  techniques: ['동등 분할'],
  held: '보류 — 로그인하면 인증 이력이 남고 서버가 그리는 화면이라 이력 없는 계정을 만들 길이 없다',
  params: z.object({
    이력없는아이디: z.string().describe('인증 이력이 없는 계정 아이디'),
    이력없는암호: z.string().describe('인증 이력이 없는 계정 암호').meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 인증이력화면(page);

  await test.step('인증 이력이 없는 계정 로그인', async () => {
    await 로그인하기(page, params.이력없는아이디, params.이력없는암호);
    await 화면.열기();
    await verify('[인증 이력] 화면이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });

  await test.step('/settings/login_activities 진입', async () => {
    await verify('"인증 이력이 존재하지 않습니다" 문구가 노출된다', await 화면.문구('인증 이력이 존재하지 않습니다').isVisible(), true);
  });
});
