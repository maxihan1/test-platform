import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';
import { 태그편집화면 } from './pages/profile-tags.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFEDIT-005',
  name: '[태그 편집] 화면이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 편집 = new 프로필편집화면(page);
  const 태그 = new 태그편집화면(page);

  await test.step('일반 회원 로그인 후 [프로필 편집] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 편집.열기();
    await verify('[해시태그 추가] 버튼이 노출된다', await 편집.해시태그추가.isVisible(), true, { blocker: true });
  });

  await test.step('[프로필 편집] [해시태그 추가] 선택', async () => {
    await 편집.해시태그추가누르기();
    await verify('[태그 편집] 화면이 노출된다', await 나타났나(태그.제목), true);
  });
});
