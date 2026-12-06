import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기 } from './helpers/admin-api.helper.js';
import { 이의낸계정만들기 } from './helpers/user-action.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 만든계정 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail-reports-fed.page.js';
import { 처벌상세화면 } from './pages/appeal-detail.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-APPEAL-004',
  name: '처벌 상세에서 [이의제기 승인] 선택 시 그 계정 [로그인 상태]가 "제한 없음" 으로 표시되고 처벌이 무효로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 제한 처벌에 이의를 낸 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    로그인상태: z.string().describe('이의 승인 뒤 로그인 상태').default('제한 없음'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 처벌 = new 처벌상세화면(page);
  const 계정화면 = new 계정상세화면(page);
  let 계정: 만든계정 | undefined;
  let 처벌번호 = '';

  try {
    await test.step('제한 처벌에 이의를 낸 신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      const 준비 = await 이의낸계정만들기(page);
      계정 = 준비.계정;
      처벌번호 = 준비.처벌번호;
      await 처벌.열기(처벌번호);
      await verify('처벌 상세에 [이의제기 승인] 버튼이 노출된다', await 처벌.이의제기승인.isVisible(), true, { blocker: true });
    });

    await test.step('처벌 상세에서 [이의제기 승인] 선택', async () => {
      await 처벌.승인누르기();
      const 무효 = await verify('처벌이 무효로 표시된다', await 처벌.무효안내뜸(), true);
      await 계정화면.열기(계정?.번호 ?? '');
      const 상태 = await verify('그 계정 [로그인 상태]가 "제한 없음" 으로 표시된다', await 계정화면.카운터값('로그인 상태'), expected.로그인상태);
      await verify('그 계정 [로그인 상태]가 "제한 없음" 으로 표시되고 처벌이 무효로 표시된다', 무효 && 상태, true);
    });
  } finally {
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
