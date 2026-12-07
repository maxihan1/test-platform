import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-BOOST-007',
  name: '메뉴에 "팔로워만 인용할 수 있는 게시물"이 노출된다',
  precondition: ['팔로워만 인용 가능한 두 번째 사용자 글'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 머리 = 'MDW-UI-BOOST-007 팔로워만 인용';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('두 번째 사용자가 팔로워만 인용 가능한 글 게시', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리, { quote_approval_policy: 'followers' });
      await 로그인하기(page, params.userId, params.userPassword);
      await 화면.열기(남.글.url);
      await verify('두 번째 사용자 글이 노출된다', await 화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('일반 회원으로 그 글 부스트 아이콘 선택', async () => {
      await 화면.부스트메뉴열기();
      await verify('메뉴에 "팔로워만 인용할 수 있는 게시물"이 노출된다', await 화면.메뉴문구('팔로워만 인용할 수 있는 게시물').isVisible(), true);
    });
  } finally {
    await 다른계정정리(남);
  }
});
