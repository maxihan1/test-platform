import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 창 } from './components/nav.component.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFEDIT-007',
  name: '"프로필 표시 설정" 창이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필편집화면(page);
  const 대화창 = new 창(page);

  await test.step('일반 회원 로그인 후 [프로필 편집] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('[프로필 편집] 화면에 [사용자 지정] 버튼이 노출된다', await 화면.표시설정.isVisible(), true, { blocker: true });
  });

  await test.step('[프로필 편집] 화면 [사용자 지정] 선택', async () => {
    await 화면.표시설정열기();
    await verify('"프로필 표시 설정" 창이 노출된다', await 대화창.글('프로필 표시 설정').isVisible(), true);
  });
});
