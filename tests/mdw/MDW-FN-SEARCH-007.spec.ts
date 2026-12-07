import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 검색화면 } from './pages/search.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SEARCH-007',
  name: '컬렉션 결과가 없는 낱말로 검색 시 [전부] 탭에 [컬렉션] 구획이 표시되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    검색어: z.string().min(1).describe('검색어 — 컬렉션 이름에 없는 낱말').default('minjun'),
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

  await test.step('컬렉션 결과가 없는 낱말로 검색', async () => {
    await 검색.검색하기(params.검색어);
    await verify('[전부] 탭에 [컬렉션] 구획이 표시되지 않는다', await 검색.구획('컬렉션').isVisible(), false);
  });
});
