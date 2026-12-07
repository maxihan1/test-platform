import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 감사로그화면 } from './pages/action-logs-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-033',
  name: 'Moderator 계정으로 "/admin/action_logs" 주소 진입 시 [감사 로그] 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({
    제목: z.string().describe('감사 로그 화면 제목').default('감사 로그'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 감사로그화면(page);

  await test.step('"/admin/action_logs" 주소 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 화면.열기();
    await verify('[감사 로그] 화면이 노출된다', (await 화면.틀.제목.innerText()).trim(), expected.제목);
  });
});
