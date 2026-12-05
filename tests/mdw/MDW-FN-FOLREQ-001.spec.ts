import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { API } from './helpers/api.helper.js';
import { 응답올때까지 } from './helpers/wait.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FOLREQ-001',
  name: '팔로우 요청이 없는 신규 가입 계정의 [홈] 화면 진입 시 오른쪽 열에 [팔로우 요청] 메뉴가 노출되지 않는다',
  precondition: ['팔로우 요청이 없는 신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('신규 가입 계정 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    const 요청들 = (await API(page, 'GET', '/api/v1/follow_requests')) as unknown[];
    await verify('받은 팔로우 요청이 0건이다', 요청들.length, 0, { blocker: true });
  });

  await test.step('[홈] 화면 진입', async () => {
    await 응답올때까지(page, /^\/api\/v1\/follow_requests$/, async () => {
      await 홈.열기();
    });
    await verify('오른쪽 열에 [팔로우 요청] 메뉴가 노출되지 않는다', await 홈.메뉴.메뉴('팔로우 요청').isVisible(), false);
  });
});
