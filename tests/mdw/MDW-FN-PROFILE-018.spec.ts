import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-018',
  name: 'blocker_baek 프로필 진입 시 "프로필 사용 불가"가 노출된다',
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
    await verify('blocker_baek 계정이 있다', (await 계정번호(page, 'blocker_baek')).length > 0, true, { blocker: true });
  });

  await test.step('blocker_baek 프로필 진입', async () => {
    await 화면.열어보기('blocker_baek');
    await verify('"프로필 사용 불가"가 노출된다', await 나타났나(화면.문구('프로필 사용 불가')), true);
  });
});
