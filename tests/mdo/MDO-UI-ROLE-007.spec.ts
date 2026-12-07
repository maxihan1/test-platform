import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ROLE-007',
  name: '[Moderator] 카드에 "6개의 권한" 이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    권한수: z.string().describe('[Moderator] 카드의 권한 수 문구').default('6개의 권한'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 역할목록화면(page);

  await test.step('역할 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('역할 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할', { blocker: true });
    await verify('[Moderator] 카드에 "6개의 권한" 이 표시된다', await 화면.권한수('Moderator'), expected.권한수);
  });
});
