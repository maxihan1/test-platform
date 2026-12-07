import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정글찾기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 검색화면 } from './pages/search.page.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SEARCH-010',
  name: '검색칸에 이 서버 글 주소 입력 후 [마스토돈에서 URL 열기] 선택 시 그 글 상세 화면으로 이동한다',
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
  const 상세 = new 글보기화면(page);
  let 글주소 = '';

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    글주소 = (await 계정글찾기(page, 'hana_photo', '남산 야경'))?.url ?? '';
    await 홈.열기();
    await verify('이 서버 글 주소가 확인된다', 글주소.startsWith('https://'), true, { blocker: true });
  });

  await test.step('검색칸에 이 서버 글 주소 입력 후 [마스토돈에서 URL 열기] 선택', async () => {
    await 검색.검색어입력(글주소);
    await 검색.빠른작업선택('마스토돈에서 URL 열기');
    await 상세.그려질때까지();
    await verify('그 글 상세 화면으로 이동한다', 상세.주소경로(), new URL(글주소).pathname);
  });
});
