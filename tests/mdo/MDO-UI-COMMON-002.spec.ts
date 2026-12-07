import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고목록화면계정 } from './pages/reports-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-COMMON-002',
  name: '선택한 [해결] 필터 링크에 밑줄이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 신고목록화면계정(page);

  await test.step('신고 목록 화면 진입 후 상태 필터 [해결] 선택', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('상태 필터 [해결] 링크가 노출된다', await 화면.상태링크('해결').isVisible(), true, { blocker: true });
    await 화면.상태고르기('해결');
    await verify('선택한 [해결] 필터 링크에 밑줄이 표시된다', await 화면.밑줄있음('해결'), true);
  });
});
