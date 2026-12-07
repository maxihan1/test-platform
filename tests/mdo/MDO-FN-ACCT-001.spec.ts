import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-001',
  name: '"/admin/accounts?origin=local" 주소 진입 시 [계정] 목록 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    제목: z.string().describe('계정 목록 화면 제목').default('계정'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('"/admin/accounts?origin=local" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?origin=local');
    const 제목 = await verify('[계정] 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), expected.제목);
    const 표 = await verify('계정 목록 줄이 1건 이상 표시된다', (await 화면.표.줄들.count()) > 0, true);
    await verify('[계정] 목록 화면이 노출된다', 제목 && 표, true);
  });
});
