import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 초대화면 } from './pages/invites.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-INVITE-004',
  name: '그 초대 [비활성화] 선택 시 그 초대가 "만료됨" 으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 초대'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 초대화면(page);
  let 전: string[] = [];
  let 새것: string[] = [];

  try {
    await test.step('초대 생성', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      전 = await 화면.초대주소들();
      await 화면.생성하기();
      새것 = (await 화면.초대주소들()).filter((주소) => !전.includes(주소));
      await verify('케이스가 만든 초대가 표시된다', 새것.length, 1, { blocker: true });
    });

    await test.step('그 초대 [비활성화] 선택', async () => {
      const 주소 = 새것[0] ?? '';
      await 화면.비활성화(주소);
      새것 = [];
      await verify('그 초대가 "만료됨" 으로 표시된다', await 화면.줄칸(주소, '만료됨').isVisible(), true);
    });
  } finally {
    for (const 주소 of 새것) await 화면.비활성화(주소).catch(() => undefined);
  }
});
