import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-008',
  name: '"차단함" 배지와 글이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('troll_kim 계정이 있다', (await 계정번호(page, 'troll_kim')).length > 0, true, { blocker: true });
  });

  await test.step('troll_kim 프로필 화면 진입', async () => {
    await 화면.관계까지열기('troll_kim');
    await 화면.글그려질때까지();
    const 배지 = await verify('"차단함" 배지가 노출된다', await 나타났나(화면.배지('차단함')), true);
    const 글 = await verify('troll_kim 글이 노출된다', await 화면.글들.모두.first().isVisible(), true);
    await verify('"차단함" 배지와 글이 노출된다', 배지 && 글, true);
  });
});
