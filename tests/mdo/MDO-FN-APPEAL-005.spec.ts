import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 이의낸계정만들기 } from './helpers/user-action.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 처벌상세화면 } from './pages/appeal-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-APPEAL-005',
  name: '그 처벌 상세 진입 시 [이의제기 승인] · [이의 제기 거절] 버튼이 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 승인한 신규 계정 이의'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 처벌 = new 처벌상세화면(page);
  let 계정: 만든계정 | undefined;
  let 처벌번호 = '';

  try {
    await test.step('신규 계정 이의 승인', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      const 준비 = await 이의낸계정만들기(page);
      계정 = 준비.계정;
      처벌번호 = 준비.처벌번호;
      await 처벌.열기(처벌번호);
      await 처벌.승인누르기();
      await verify('처벌이 무효로 표시된다', await 처벌.무효안내뜸(), true, { blocker: true });
    });

    await test.step('그 처벌 상세 진입', async () => {
      await 처벌.열기(처벌번호);
      const 승인 = await verify('[이의제기 승인] 버튼이 노출되지 않는다', await 처벌.이의제기승인.isVisible(), false);
      const 거절 = await verify('[이의 제기 거절] 버튼이 노출되지 않는다', await 처벌.이의제기거절.isVisible(), false);
      await verify('[이의제기 승인] · [이의 제기 거절] 버튼이 노출되지 않는다', 승인 && 거절, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
