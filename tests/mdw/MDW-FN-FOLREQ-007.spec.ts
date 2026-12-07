import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 팔로우요청화면 } from './pages/follow-requests.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FOLREQ-007',
  name: '/follow_requests 화면 진입 시 "아직 팔로우 요청이 없습니다. 요청을 받았을 때 여기에 나타납니다." 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 요청 = new 팔로우요청화면(page);

  await test.step('신규 가입 계정 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정의 사용자명을 읽는다', (await 내사용자명(page)).length > 0, true, { blocker: true });
  });

  await test.step('/follow_requests 화면 진입', async () => {
    await 요청.열기();
    await verify('"아직 팔로우 요청이 없습니다. 요청을 받았을 때 여기에 나타납니다." 문구가 노출된다', await 요청.빈안내.isVisible(), true);
  });
});
