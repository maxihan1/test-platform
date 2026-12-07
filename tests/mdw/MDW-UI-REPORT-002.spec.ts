import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 신고창 } from './pages/report.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-REPORT-002',
  name: '프로필 [계정 신고] 선택 시 신고 창이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 신고 = new 신고창(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('hana_photo 프로필 [계정 신고] 선택', async () => {
    await 신고.프로필메뉴에서열기('hana_photo');
    await verify('프로필 [계정 신고] 선택 시 신고 창이 노출된다', await 신고.창.상자.isVisible(), true);
  });
});
