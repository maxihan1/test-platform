import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-MUTE-005',
  name: '"troll_kim 님을 차단 해제할까요?" 창이 노출된다',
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
    await 화면.관계까지열기('troll_kim');
    await verify('[차단 해제] 버튼이 노출된다', await 화면.차단해제.isVisible(), true, { blocker: true });
  });

  await test.step('troll_kim 프로필 [차단 해제] 선택', async () => {
    await 화면.누르기(화면.차단해제);
    await verify('"troll_kim 님을 차단 해제할까요?" 창이 노출된다', await 나타났나(화면.뜬창.글('troll_kim 님을 차단 해제할까요?')), true);
  });
});
