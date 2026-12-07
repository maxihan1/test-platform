import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정게시물화면 } from './pages/account-statuses.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACCT-059',
  name: 'daily_woo 계정 게시물 첫 페이지 진입 시 21번째 게시물은 첫 페이지에 표시되지 않고 다음 페이지 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 게시물 21건 이상인 daily_woo'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글쓴이: z.string().min(1).describe('게시물 21건 이상인 계정 아이디 — 시드 계정').default('daily_woo'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정게시물화면(page);
  let 번호 = '';
  let 스물하나째 = '';

  await test.step('daily_woo 계정 게시물 둘째 페이지 첫 글 확인', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    번호 = await 계정번호찾기(page, params.글쓴이);
    await 화면.열기(번호);
    await 화면.그려질때까지();
    await 화면.다음쪽가기();
    스물하나째 = (await 화면.표.줄들.first().innerText()).trim();
    await verify('둘째 페이지에 게시물이 1건 이상 표시된다', 스물하나째 !== '', true, { blocker: true });
  });

  await test.step('daily_woo 계정 게시물 첫 페이지 진입', async () => {
    await 화면.열기(번호);
    await 화면.그려질때까지();
    const 첫쪽 = (await 화면.표.줄들.allInnerTexts()).map((t) => t.trim());
    const 없음 = await verify('21번째 게시물은 첫 페이지에 표시되지 않는다', 첫쪽.includes(스물하나째), false);
    const 다음 = await verify('다음 페이지 링크가 노출된다', await 화면.다음쪽.isVisible(), true);
    await verify('21번째 게시물은 첫 페이지에 표시되지 않고 다음 페이지 링크가 노출된다', 없음 && 다음, true);
  });
});
