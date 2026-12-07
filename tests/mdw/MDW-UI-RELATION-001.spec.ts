import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-RELATION-001',
  name: '팔로우 버튼이 비활성화된다',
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

  await test.step('blocker_baek 프로필 화면 진입', async () => {
    await 화면.관계까지열기('blocker_baek');
    await verify('팔로우 버튼이 비활성화된다', await 화면.팔로우.isDisabled(), true);
  });
});
