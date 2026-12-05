import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-015',
  name: '[리스트에 추가…] · [프로필에 추천하기] 항목이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인 후 minjun_dev 프로필 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.관계까지열기('minjun_dev');
    await verify('[언팔로우] 버튼이 노출된다', await 화면.언팔로우.isVisible(), true, { blocker: true });
  });

  await test.step('팔로우 중인 minjun_dev 프로필 [⋯] 메뉴 선택', async () => {
    await 화면.메뉴열기();
    const 리스트 = await verify('[리스트에 추가…] 항목이 노출된다', await 화면.메뉴항목('리스트에 추가…').isVisible(), true);
    const 추천 = await verify('[프로필에 추천하기] 항목이 노출된다', await 화면.메뉴항목('프로필에 추천하기').isVisible(), true);
    await verify('[리스트에 추가…] · [프로필에 추천하기] 항목이 노출된다', 리스트 && 추천, true);
  });
});
