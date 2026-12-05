import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';
import { 검색화면 } from './pages/search.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-SEARCH-007',
  name: 'hana_photo 프로필 화면으로 이동한다',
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
  const 대상 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 홈.열기();
    await verify('검색칸이 노출된다', await 홈.메뉴.검색칸.isVisible(), true, { blocker: true });
  });

  await test.step('검색칸에 "hana_photo" 입력', async () => {
    await 검색.검색어입력('hana_photo');
    await verify('[빠른 작업]에 "@hana_photo 프로필로 이동"이 노출된다', await 검색.빠른작업('@hana_photo 프로필로 이동').isVisible(), true, { blocker: true });
  });

  await test.step('[빠른 작업] "@hana_photo 프로필로 이동" 선택', async () => {
    await 검색.빠른작업선택('@hana_photo 프로필로 이동');
    await 대상.그려질때까지();
    await verify('hana_photo 프로필 화면으로 이동한다', 대상.주소경로(), '/@hana_photo');
  });
});
