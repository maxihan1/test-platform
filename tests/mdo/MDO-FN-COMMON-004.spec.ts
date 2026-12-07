import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-COMMON-004',
  name: '계정 목록 화면 진입 시 한 페이지에 계정이 40건 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 승인 대기 아닌 로컬 계정 41건 이상'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    쪽당건수: z.number().describe('한 페이지 계정 수').default(40),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?origin=local');
    await verify('다음 페이지 링크가 노출된다', await 화면.다음쪽.isVisible(), true, { blocker: true });
    await verify('한 페이지에 계정이 40건 표시된다', await 화면.표.줄들.count(), expected.쪽당건수);
  });
});
