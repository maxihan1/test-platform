import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 처벌상세화면 } from './pages/appeal-detail.page.js';
import { 이의제기화면 } from './pages/appeals.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-APPEAL-003',
  name: '처벌 상세에 [이의제기 승인] · [이의 제기 거절] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 이의제기 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이의제기화면(page);
  const 상세 = new 처벌상세화면(page);

  await test.step('이의제기 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('troll_kim 이의 행이 노출된다', await 화면.이의줄('troll_kim').first().isVisible(), true, { blocker: true });
  });

  await test.step('troll_kim 이의 행 선택', async () => {
    await 화면.이의줄선택('troll_kim');
    await 상세.그려질때까지();
    const 승인 = await verify('처벌 상세에 [이의제기 승인] 버튼이 노출된다', await 상세.이의제기승인.isVisible(), true);
    const 거절 = await verify('처벌 상세에 [이의 제기 거절] 버튼이 노출된다', await 상세.이의제기거절.isVisible(), true);
    await verify('처벌 상세에 [이의제기 승인] · [이의 제기 거절] 버튼이 노출된다', 승인 && 거절, true);
  });
});
