import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-002',
  name: '두 번째 사용자 글 [자세히] 메뉴 [멘션] 선택 시 작성 상자 본문에 "@qa_user2"가 입력된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-COMPOSE-002 둘째 글';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('두 번째 사용자 글 게시 후 일반 회원으로 글 화면 진입', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리);
      await 로그인하기(page, params.userId, params.userPassword);
      await 글화면.열기(남.글.url);
      await verify('두 번째 사용자 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('두 번째 사용자 글 [자세히] 메뉴 [멘션] 선택', async () => {
      await 글화면.메뉴열기();
      await 글화면.메뉴항목선택('@qa_user2 님에게 멘션');
      await verify('작성 상자 본문에 "@qa_user2"가 입력된다', (await 화면.본문값기다리기()).includes('@qa_user2'), true);
    });

  } finally {
    await 다른계정정리(남);
  }
});
