import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-010',
  name: '"팔로워" · "팔로잉" · "게시물" · "가입" 숫자가 노출된다',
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
    await 화면.열기('hana_photo');
    await verify('hana_photo 프로필 화면이 노출된다', await 화면.이름.isVisible(), true, { blocker: true });
  });

  await test.step('hana_photo 프로필 화면 진입', async () => {

    const 팔로워 = await verify('"팔로워" 숫자가 노출된다', await 화면.숫자('팔로워').isVisible(), true);
    const 팔로잉 = await verify('"팔로잉" 숫자가 노출된다', await 화면.숫자('팔로잉').isVisible(), true);
    const 게시물 = await verify('"게시물" 숫자가 노출된다', await 화면.숫자('게시물').isVisible(), true);
    const 가입 = await verify('"가입" 날짜가 노출된다', await 화면.숫자('가입').isVisible(), true);
    await verify('"팔로워" · "팔로잉" · "게시물" · "가입" 숫자가 노출된다', 팔로워 && 팔로잉 && 게시물 && 가입, true);
  });
});
