import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기 } from './helpers/api.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-VISIBLE-005',
  name: '그 계정으로 내 글 인용 시 작성 상자에 그 글이 인용으로 붙는다',
  precondition: ['신규 가입 계정의 팔로워만 글'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-VISIBLE-005 글';

  await test.step('신규 가입 계정으로 로그인 후 내 글 게시', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    const 글 = await 글올리기(page, 머리, { 공개범위: 'private' });
    await 글화면.열기(글.url);
    await verify('내 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
  });

  await test.step('그 계정으로 내 글 인용', async () => {
    await 글화면.부스트메뉴열기();
    await 글화면.메뉴항목선택('인용');
    const 붙음 = await 화면.인용취소.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('작성 상자에 그 글이 인용으로 붙는다', 붙음 && (await 화면.인용글(머리).isVisible()), true);
  });
});
