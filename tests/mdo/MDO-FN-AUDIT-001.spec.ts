import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 감사로그화면 } from './pages/action-logs.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-AUDIT-001',
  name: '"/admin/action_logs" 주소 진입 시 [감사 로그] 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    제목: z.string().describe('감사 로그 화면 제목').default('감사 로그'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 로그 = new 감사로그화면(page);

  await test.step('"/admin/action_logs" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 로그.열기();
    await verify('[감사 로그] 화면이 노출된다', (await 로그.틀.제목.innerText()).trim(), expected.제목);
  });
});
