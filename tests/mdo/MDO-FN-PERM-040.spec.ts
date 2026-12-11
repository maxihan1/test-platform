import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 유행게시물화면 } from './pages/trends-statuses-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-040',
  name: '유행하는 게시물 화면 진입 시 Moderator 사이드바에 [추천과 유행] · [유행하는 게시물] · [유행하는 해시태그] · [유행하는 링크] · [팔로우 추천] · [중재] · [관리] · [로그아웃] 만 노출된다',
  platforms: ['desktop'],
  precondition: ['Moderator 계정 로그인 상태'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({
    관리메뉴: z.string().describe('[추천과 유행] 부터 끝까지 사이드바 메뉴 이름').default('추천과 유행, 유행하는 게시물, 유행하는 해시태그, 유행하는 링크, 팔로우 추천, 중재, 관리, 로그아웃'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 유행게시물화면(page);

  await test.step('유행하는 게시물 화면 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 화면.열기();
    await verify('유행하는 게시물 화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    const 이름들 = await 화면.사이드바메뉴이름들();
    await verify('Moderator 사이드바에 [추천과 유행] · [유행하는 게시물] · [유행하는 해시태그] · [유행하는 링크] · [팔로우 추천] · [중재] · [관리] · [로그아웃] 만 노출된다', 이름들.slice(이름들.indexOf('추천과 유행')).join(', '), expected.관리메뉴);
  });
});
