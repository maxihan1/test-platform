import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 좋아요화면 } from './pages/favourites.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FAV-005',
  name: '[좋아요] 화면 진입 시 "아직 좋아요한 게시물이 없습니다." 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 좋아요화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 화면.메뉴.그려질때까지();
    await verify('[메인] 메뉴가 노출된다', await 화면.메뉴.메인.isVisible(), true, { blocker: true });
  });

  await test.step('[좋아요] 화면 진입', async () => {
    await 화면.열기();
    await verify('"아직 좋아요한 게시물이 없습니다." 문구가 노출된다', await 화면.문구('아직 좋아요한 게시물이 없습니다. 게시물을 좋아요 하면 여기에 나타납니다.').isVisible(), true);
  });
});
