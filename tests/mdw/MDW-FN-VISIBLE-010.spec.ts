import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기 } from './helpers/api.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-VISIBLE-010',
  name: '그 글을 공개 범위 [공개]로 인용 게시 요청 시 "자신의 비공개 게시물을 공개 게시물로 인용할 수 없습니다." 문구가 노출된다',
  precondition: ['내 팔로워만 글이 있는 신규 가입 계정 로그인 상태'],
  held: '보류 — Test timeout of 30000ms exceeded. (비공개 글을 인용할 때 공개 범위 목록에 [공개]가 없어 [공개]로 게시 요청을 할 수 없다)',
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-VISIBLE-010 글';

  await test.step('신규 가입 계정으로 로그인 후 내 글 게시', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    const 글 = await 글올리기(page, 머리, { 공개범위: 'private' });
    await 글화면.열기(글.url);
    await verify('내 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
  });

  await test.step('그 글을 공개 범위 [공개]로 인용 게시 요청', async () => {
    await 글화면.부스트메뉴열기();
    await 글화면.메뉴항목선택('인용');
    await 화면.인용될때까지();
    await 화면.공개범위바꾸기('공개');
    await 화면.쓰기('MDW-FN-VISIBLE-010 공개 인용');
    await 화면.게시하고응답기다리기(10_000);
    const 떴다 = await 화면.화면문구('자신의 비공개 게시물을 공개 게시물로 인용할 수 없습니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"자신의 비공개 게시물을 공개 게시물로 인용할 수 없습니다." 문구가 노출된다', 떴다, true);
  });
});
