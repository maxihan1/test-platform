import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정글찾기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-BOOST-008',
  name: '메뉴에 "인용을 비허용한 게시물"이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  let 주소 = '';

  await test.step('일반 회원 로그인 후 글 찾기', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    주소 = (await 계정글찾기(page, 'seoyeon_books', '이 글은 인용할 수 없게 설정했어요'))?.url ?? '';
    await verify('찾는 글 주소가 조회된다', 주소 !== '', true, { blocker: true });
  });

  await test.step('seoyeon_books 인용 불가 글 부스트 아이콘 선택', async () => {
    await 화면.열기(주소);
    await 화면.부스트메뉴열기();
    await verify('메뉴에 "인용을 비허용한 게시물"이 노출된다', await 화면.메뉴문구('인용을 비허용한 게시물').isVisible(), true);
  });
});
