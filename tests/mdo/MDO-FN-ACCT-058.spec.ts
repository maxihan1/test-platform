import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정게시물화면 } from './pages/account-statuses.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-058',
  name: 'daily_woo 계정 게시물 화면 진입 시 게시물이 20건 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 게시물 21건 이상인 daily_woo'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글쓴이: z.string().min(1).describe('게시물 21건 이상인 계정 아이디 — 시드 계정').default('daily_woo'),
  }),
  expected: z.object({
    쪽당건수: z.number().describe('한 페이지 게시물 수').default(20),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정게시물화면(page);

  await test.step('daily_woo 계정 게시물 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기(await 계정번호찾기(page, params.글쓴이));
    await 화면.그려질때까지();
    await verify('다음 페이지 링크가 노출된다', await 화면.다음쪽.isVisible(), true, { blocker: true });
    await verify('게시물이 20건 표시된다', await 화면.표.줄들.count(), expected.쪽당건수);
  });
});
