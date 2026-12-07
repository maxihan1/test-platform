import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MUTE-007',
  name: '뮤트한 noisy_cho 프로필 진입 시 noisy_cho 글이 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('noisy_cho 계정이 있다', (await 계정번호(page, 'noisy_cho')).length > 0, true, { blocker: true });
  });

  await test.step('noisy_cho 프로필 진입', async () => {
    await 화면.열기('noisy_cho');
    await verify('noisy_cho 글이 표시된다', await 나타났나(화면.글들.모두.first()), true);
  });
});
