import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 검색화면 } from './pages/search.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SEARCH-002',
  name: '검색칸에 https:// 주소 입력 시 [빠른 작업]에 [마스토돈에서 URL 열기]가 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    주소: z.string().min(1).describe('입력할 주소 — https:// 로 시작하는 주소').default('https://mastodon.maxihan.com/@hana_photo'),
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

  await test.step('검색칸에 https:// 주소 입력', async () => {
    await 검색.검색어입력(params.주소);
    await verify('[빠른 작업]에 [마스토돈에서 URL 열기]가 표시된다', await 검색.빠른작업('마스토돈에서 URL 열기').isVisible(), true);
  });
});
