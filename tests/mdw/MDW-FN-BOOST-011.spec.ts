import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기 } from './helpers/api.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-BOOST-011',
  name: '조용한 공개 글 부스트 메뉴 [인용] 선택 시 "조용한 공개 게시물 인용하기" 안내가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-BOOST-011 글';

  await test.step('신규 가입 계정으로 로그인 후 글 준비', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    const 글 = await 글올리기(page, 머리, { 공개범위: 'unlisted' });
    await 글화면.열기(글.url);
    await verify('글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
  });

  await test.step('조용한 공개 글 부스트 메뉴 [인용] 선택', async () => {
    await 글화면.부스트메뉴열기();
    await 글화면.메뉴항목선택('인용');
    const 떴다 = await 글화면.화면문구('조용한 공개 게시물 인용하기').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"조용한 공개 게시물 인용하기" 안내가 노출된다', 떴다, true);
  });
});
