import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { API } from './helpers/api.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FOLREQ-002',
  name: '팔로우 요청이 있는 일반 회원의 [홈] 화면 진입 시 팔로우 요청이 있는 계정의 오른쪽 열에 [팔로우 요청] 메뉴가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    const 요청들 = (await API(page, 'GET', '/api/v1/follow_requests')) as unknown[];
    await verify('받은 팔로우 요청이 1건 이상이다', 요청들.length > 0, true, { blocker: true });
  });

  await test.step('[홈] 화면 진입', async () => {
    await 홈.열기();
    await verify('팔로우 요청이 있는 계정의 오른쪽 열에 [팔로우 요청] 메뉴가 노출된다', await 나타났나(홈.메뉴.메뉴('팔로우 요청')), true);
  });
});
