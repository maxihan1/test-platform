import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-026',
  name: '[계정] 목록 "/admin/accounts" 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 계정 목록 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    초기화주소: z.string().describe('[초기화] 뒤 주소').default('/admin/accounts'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?origin=local');
    await verify('[초기화] 링크가 노출된다', await 화면.초기화링크.isVisible(), true, { blocker: true });
  });

  await test.step('[초기화] 선택', async () => {
    await 화면.초기화누르기();
    await verify('[계정] 목록 "/admin/accounts" 화면으로 이동한다', 화면.주소글(), expected.초기화주소);
  });
});
