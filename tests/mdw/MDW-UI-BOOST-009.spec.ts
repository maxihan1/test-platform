import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정글찾기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-BOOST-009',
  name: '상세 화면 인용 글 원글 자리에 "게시물 대기중"이 노출된다',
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
    주소 = (await 계정글찾기(page, 'hana_photo', '승인을 기다리는 인용 글'))?.url ?? '';
    await verify('찾는 글 주소가 조회된다', 주소 !== '', true, { blocker: true });
  });

  await test.step('hana_photo 승인 대기 인용 글 상세 진입', async () => {
    await 화면.열기(주소);
    await verify('상세 화면 인용 글 원글 자리에 "게시물 대기중"이 노출된다', await 화면.문구('게시물 대기중').isVisible(), true);
  });
});
