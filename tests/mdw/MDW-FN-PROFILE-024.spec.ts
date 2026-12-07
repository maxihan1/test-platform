import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-024',
  name: 'fan_ryu 프로필 [맞팔로우] 선택 시 버튼이 [언팔로우]로 변경된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  try {
    await test.step('일반 회원 로그인 후 fan_ryu 프로필 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 화면.관계까지열기('fan_ryu');
      await verify('[맞팔로우] 버튼이 노출된다', await 화면.맞팔로우.isVisible(), true, { blocker: true });
    });

    await test.step('fan_ryu 프로필 [맞팔로우] 선택', async () => {
      await 화면.관계버튼누르기(화면.맞팔로우);
      await verify('버튼이 [언팔로우]로 변경된다', await 나타났나(화면.언팔로우), true);
    });
  } finally {
    await 관계바꾸기(page, 'fan_ryu', 'unfollow');
  }
});
