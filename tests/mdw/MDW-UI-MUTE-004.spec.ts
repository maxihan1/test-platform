import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-MUTE-004',
  name: '"사용자를 차단할까요?" 창에 "서로 멘션하거나, 팔로우하거나, 인용할 수 없습니다." 문구가 노출된다',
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
    await 화면.열기('hana_photo');
    await verify('[⋯] 메뉴 버튼이 노출된다', await 화면.메뉴.isVisible(), true, { blocker: true });
  });

  await test.step('hana_photo [계정 차단] 선택', async () => {
    await 화면.메뉴로확인창열기('계정 차단');
    const 창 = await verify('"사용자를 차단할까요?" 창이 노출된다', await 나타났나(화면.뜬창.글('사용자를 차단할까요?')), true);
    const 문구 = await verify('"서로 멘션하거나, 팔로우하거나, 인용할 수 없습니다." 문구가 노출된다', await 화면.뜬창.글('서로 멘션하거나, 팔로우하거나, 인용할 수 없습니다.').isVisible(), true);
    await verify('"사용자를 차단할까요?" 창에 "서로 멘션하거나, 팔로우하거나, 인용할 수 없습니다." 문구가 노출된다', 창 && 문구, true);
  });
});
