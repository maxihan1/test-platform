import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정글찾기, 글지우기, 내글지우기 } from './helpers/api.helper.js';
import { 작성화면 } from './pages/compose.page.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-BOOST-005',
  name: '일반 회원으로 그 글 인용 게시 시 인용 글 원글 자리에 "게시물 대기중"이 노출되지 않는다',
  precondition: ['인용 승인 필요 정책 글이 있는 minjun_dev'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-BOOST-005 인용';
  let 주소 = '';
  let 인용번호 = '';

  try {
    await test.step('일반 회원 로그인 후 minjun_dev 인용 승인제 글 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      주소 = (await 계정글찾기(page, 'minjun_dev', '이 글을 인용하려면 제 승인이 필요해요'))?.url ?? '';
      await verify('minjun_dev 인용 승인제 글 주소가 조회된다', 주소 !== '', true, { blocker: true });
      await 글화면.열기(주소);
      await verify('minjun_dev 인용 승인제 글이 노출된다', await 글화면.부스트메뉴열기().then(() => true, () => false), true, { blocker: true });
    });

    await test.step('일반 회원으로 그 글 인용 게시', async () => {
      await 글화면.메뉴항목(/^인용/).click();
      await 화면.인용될때까지();
      await 화면.쓰기(머리);
      인용번호 = (await 화면.게시하고응답()).id;
      await verify('인용 글이 게시된다', 인용번호 !== '', true);
      await verify('인용 글 원글 자리에 "게시물 대기중"이 노출되지 않는다', await 화면.화면문구('게시물 대기중').isVisible(), false);
    });
  } finally {
    if (인용번호) await 글지우기(page, 인용번호);
  }
});
