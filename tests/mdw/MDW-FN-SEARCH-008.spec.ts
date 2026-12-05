import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 검색화면 } from './pages/search.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SEARCH-008',
  name: '검색 결과 [게시물] 탭 선택 시 "결과가 없습니다." 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    검색어: z.string().min(1).describe('검색어 — 영문 소문자로 된 낱말').default('hana'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 검색 = new 검색화면(page);

  await test.step('일반 회원 로그인 후 검색 결과 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 홈.열기();
    await 검색.검색하기(params.검색어);
    await verify('[게시물] 탭이 노출된다', await 검색.탭('게시물').isVisible(), true, { blocker: true });
  });

  await test.step('검색 결과 [게시물] 탭 선택', async () => {
    await 검색.탭선택('게시물');
    const 떴다 = await 검색.결과없음.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"결과가 없습니다." 문구가 노출된다', 떴다, true);
  });
});
