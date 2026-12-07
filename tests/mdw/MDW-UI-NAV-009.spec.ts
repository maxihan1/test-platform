import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { API } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NAV-009',
  name: '내 프로필 화면으로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 프로필 = new 프로필동작화면(page);
  let 내주소 = '';

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 홈.열기();
    await verify('[홈] 화면 제목이 노출된다', await 홈.제목.isVisible(), true, { blocker: true });
  });

  await test.step('왼쪽 열 프로필 카드 선택', async () => {
    내주소 = `/@${((await API(page, 'GET', '/api/v1/accounts/verify_credentials')) as { username: string }).username}`;
    await 홈.프로필카드선택();
    await 프로필.이름.waitFor();
    await verify('내 프로필 화면으로 이동한다', 프로필.주소경로(), 내주소);
  });
});
