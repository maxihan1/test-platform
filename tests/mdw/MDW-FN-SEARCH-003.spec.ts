import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 검색화면 } from './pages/search.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SEARCH-003',
  name: '검색칸에 "minjun" 입력 시 [빠른 작업]에 "minjun에 맞는 게시물"이 표시되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    검색어: z.string().min(1).describe('검색어 — 영문 소문자로 된 낱말').default('minjun'),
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

  await test.step('검색칸에 "minjun" 입력', async () => {
    await 검색.검색어입력(params.검색어);
    await verify('[빠른 작업]에 "minjun에 맞는 게시물"이 표시되지 않는다', await 검색.빠른작업(`${params.검색어}에 맞는 게시물`).isVisible(), false);
  });
});
