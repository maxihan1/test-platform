import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 검색화면 } from './pages/search.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-SEARCH-005',
  name: '"게시물, 프로필, 해시태그를 검색해보세요." 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 검색 = new 검색화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
  });

  await test.step('/search 화면 진입', async () => {
    await 검색.열기();
    await verify('"게시물, 프로필, 해시태그를 검색해보세요." 문구가 노출된다', await 검색.빈검색안내.isVisible(), true);
  });
});
