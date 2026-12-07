import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';
import { 팔로워목록화면 } from './pages/follow-list.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-016',
  name: '팔로워 계정 카드 목록이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  const 목록 = new 팔로워목록화면(page);

  await test.step('일반 회원 로그인 후 hana_photo 프로필 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기('hana_photo');
    await verify('[팔로워] 링크가 노출된다', await 화면.팔로워수.isVisible(), true, { blocker: true });
  });

  await test.step('hana_photo 프로필 [팔로워] 선택', async () => {
    await 화면.누르기(화면.팔로워수);
    await verify('팔로워 계정 카드 목록이 노출된다', await 나타났나(목록.카드들.first()), true);
  });
});
