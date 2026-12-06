import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 감사로그화면 } from './pages/action-logs.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-AUDIT-002',
  name: '"/admin/action_logs" 주소 진입 시 감사 기록 보기 권한 없는 사용자에게 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['역할 없는 사용자 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('역할 없는 사용자 아이디').optional().meta({ secret: true, account: '사용자' }),
    userPassword: z.string().describe('역할 없는 사용자 비밀번호').optional().meta({ secret: true, account: '사용자' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('권한 없는 계정이 받는 응답 코드').default(403),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 로그 = new 감사로그화면(page);

  await test.step('"/admin/action_logs" 주소 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('감사 기록 보기 권한 없는 사용자에게 403 화면이 노출된다', await 로그.주소열기(), expected.응답코드);
  });
});
