import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 검색화면 } from './pages/search.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-SEARCH-004',
  name: '탭 [전부] · [프로필] · [해시태그] · [게시물]과 결과 구획 [모두 보기]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 검색 = new 검색화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 홈.열기();
    await verify('검색칸이 노출된다', await 홈.메뉴.검색칸.isVisible(), true, { blocker: true });
  });

  await test.step('검색칸에 "hana" 입력 후 Enter 키 입력', async () => {
    await 검색.검색하기('hana');
    const 전부 = await verify('[전부] 탭이 노출된다', await 검색.탭('전부').isVisible(), true);
    const 프로필 = await verify('[프로필] 탭이 노출된다', await 검색.탭('프로필').isVisible(), true);
    const 해시태그 = await verify('[해시태그] 탭이 노출된다', await 검색.탭('해시태그').isVisible(), true);
    const 게시물 = await verify('[게시물] 탭이 노출된다', await 검색.탭('게시물').isVisible(), true);
    const 모두보기 = await verify('결과 구획 [모두 보기]가 노출된다', await 검색.모두보기.isVisible(), true);
    await verify('탭 [전부] · [프로필] · [해시태그] · [게시물]과 결과 구획 [모두 보기]가 노출된다', 전부 && 프로필 && 해시태그 && 게시물 && 모두보기, true);
  });
});
