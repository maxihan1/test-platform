import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 확인창글받기 } from './helpers/account-prep.helper.js';
import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정게시물화면 } from './pages/account-statuses.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-028',
  name: '게시물 신고 "확실합니까?" 확인 창이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · qa_user2 계정 게시물 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('게시물이 있는 로컬 계정 아이디').default('qa_user2'),
  }),
  expected: z.object({
    확인문구: z.string().describe('확인 창 문구').default('확실합니까?'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정게시물화면(page);

  await test.step('qa_user2 계정 게시물 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기(await 계정번호찾기(page, params.대상아이디));
    await 화면.그려질때까지();
    await verify('게시물 목록 첫 줄이 노출된다', await 화면.표.줄들.first().isVisible(), true, { blocker: true });
  });

  await test.step('게시물 체크 후 [신고] 선택', async () => {
    await 화면.첫글체크();
    const 창 = await 확인창글받기(page, false);
    await 화면.신고만누르기();
    await 화면.틀.제목.waitFor();
    await verify('게시물 신고 "확실합니까?" 확인 창이 노출된다', 창.글(), expected.확인문구);
  });
});
