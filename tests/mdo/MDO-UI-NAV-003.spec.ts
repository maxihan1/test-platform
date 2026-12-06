import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 유행게시물화면 } from './pages/trends-statuses-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-NAV-003',
  name: '사이드바 [추천과 유행] 묶음에 [유행하는 게시물] · [유행하는 해시태그] · [유행하는 링크] · [팔로우 추천] 메뉴가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유행게시물화면(page);

  await test.step('유행하는 게시물 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('유행하는 게시물 화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    const 보임1 = await verify('[추천과 유행] 묶음에 [유행하는 게시물] 메뉴가 노출된다', await 화면.묶음메뉴보임('추천과 유행', '유행하는 게시물'), true);
    const 보임2 = await verify('[추천과 유행] 묶음에 [유행하는 해시태그] 메뉴가 노출된다', await 화면.묶음메뉴보임('추천과 유행', '유행하는 해시태그'), true);
    const 보임3 = await verify('[추천과 유행] 묶음에 [유행하는 링크] 메뉴가 노출된다', await 화면.묶음메뉴보임('추천과 유행', '유행하는 링크'), true);
    const 보임4 = await verify('[추천과 유행] 묶음에 [팔로우 추천] 메뉴가 노출된다', await 화면.묶음메뉴보임('추천과 유행', '팔로우 추천'), true);
    await verify('사이드바 [추천과 유행] 묶음에 [유행하는 게시물] · [유행하는 해시태그] · [유행하는 링크] · [팔로우 추천] 메뉴가 노출된다', 보임1 && 보임2 && 보임3 && 보임4, true);
  });
});
