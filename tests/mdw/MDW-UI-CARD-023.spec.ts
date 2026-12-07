import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리, 부스트취소, 부스트하기 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-023',
  name: '부스트한 글 메뉴에 [고정] 항목이 노출되지 않는다',
  precondition: ['부스트한 글이 있는 일반 회원 로그인 상태'],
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
  const 머리 = 'MDW-UI-CARD-023 부스트할 글';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('두 번째 사용자 글을 일반 회원이 부스트', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리);
      await 로그인하기(page, params.userId, params.userPassword);
      await 부스트하기(page, 남.글.id);
      await 화면.프로필열기('qa_user1');
      await 화면.글들.글(머리).끌어오기();
      await verify('부스트한 글이 노출된다', await 화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('부스트한 글 [자세히] 메뉴 선택', async () => {
      await 화면.카드메뉴열기(화면.글들.글(머리));
      await verify('부스트한 글 메뉴에 [고정] 항목이 노출되지 않는다', await 화면.정확한메뉴항목('고정').isVisible(), false);
    });
  } finally {
    if (남) await 부스트취소(page, 남.글.id);
    await 다른계정정리(남);
  }
});
