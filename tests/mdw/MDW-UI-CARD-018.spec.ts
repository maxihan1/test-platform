import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-018',
  name: '[내 게시물을 @jiho_cafe의 게시물에서 삭제] 항목이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 카드 = 화면.글들.글('시험 계정 반가워요');

  await test.step('일반 회원 로그인 후 jiho_cafe 프로필 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('일반 회원 계정 번호가 조회된다', (await 내번호(page)) !== '', true, { blocker: true });
    await 화면.프로필열기('jiho_cafe');
    await 카드.끌어오기();
    await verify('jiho_cafe 인용 글이 노출된다', await 카드.답장.isVisible(), true, { blocker: true });
  });

  await test.step('jiho_cafe 의 qa_user1 글 인용 글 [자세히] 메뉴 선택', async () => {
    await 화면.카드메뉴열기(카드);
    await verify('[내 게시물을 @jiho_cafe의 게시물에서 삭제] 항목이 노출된다', await 화면.메뉴항목('내 게시물을 @jiho_cafe의 게시물에서 삭제').isVisible(), true);
  });
});
