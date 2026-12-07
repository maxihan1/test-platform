import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFEDIT-001',
  name: '/profile/edit 화면으로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  const 편집 = new 프로필편집화면(page);

  await test.step('일반 회원 로그인 후 내 프로필 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.내프로필열기(await 내사용자명(page));
    await verify('[프로필 편집] 버튼이 노출된다', await 화면.프로필편집.isVisible(), true, { blocker: true });
  });

  await test.step('내 프로필 [프로필 편집] 선택', async () => {
    await 화면.누르기(화면.프로필편집);
    await 나타났나(편집.제목);
    await verify('/profile/edit 화면으로 이동한다', 편집.주소경로(), '/profile/edit');
  });
});
