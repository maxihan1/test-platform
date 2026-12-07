import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 뮤트목록화면 } from './pages/mutes.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-MUTE-001',
  name: 'noisy_cho 줄과 [뮤트 해제]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 뮤트 = new 뮤트목록화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('noisy_cho 계정이 있다', (await 계정번호(page, 'noisy_cho')).length > 0, true, { blocker: true });
  });

  await test.step('/mutes 화면 진입', async () => {
    await 뮤트.열기();
    const 줄 = await verify('noisy_cho 줄이 노출된다', await 뮤트.줄('noisy_cho').isVisible(), true);
    const 버튼 = await verify('[뮤트 해제] 버튼이 노출된다', await 나타났나(뮤트.줄버튼('noisy_cho', '뮤트 해제')), true);
    await verify('noisy_cho 줄과 [뮤트 해제]가 노출된다', 줄 && 버튼, true);
  });
});
