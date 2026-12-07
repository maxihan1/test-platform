import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-017',
  name: '[@qa_user2 님에게 멘션] · [개인 멘션] · [뮤트] · [차단] · [이 게시물을 필터] · [@qa_user2 신고하기] 항목이 노출된다',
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
  const 화면 = new 글보기화면(page);
  const 머리 = 'MDW-UI-CARD-017 둘째 글';
  let 남: 다른계정글 | undefined;

  try {
    await test.step('두 번째 사용자 글 게시 후 글 화면 진입', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리);
      await 로그인하기(page, params.userId, params.userPassword);
      await 화면.프로필열기('qa_user2');
      await verify('두 번째 사용자 글이 노출된다', await 화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('두 번째 사용자 글 [자세히] 메뉴 선택', async () => {
      await 화면.카드메뉴열기(화면.글들.글(머리));
      const 멘션 = await verify('[@qa_user2 님에게 멘션] 항목이 노출된다', await 화면.메뉴항목('@qa_user2 님에게 멘션').isVisible(), true);
      const 개인 = await verify('[개인 멘션] 항목이 노출된다', await 화면.메뉴항목('개인 멘션').isVisible(), true);
      const 뮤트 = await verify('[뮤트] 항목이 노출된다', await 화면.메뉴항목('뮤트').isVisible(), true);
      const 차단 = await verify('[차단] 항목이 노출된다', await 화면.메뉴항목('차단').isVisible(), true);
      const 필터 = await verify('[이 게시물을 필터] 항목이 노출된다', await 화면.메뉴항목('이 게시물을 필터').isVisible(), true);
      const 신고 = await verify('[@qa_user2 신고하기] 항목이 노출된다', await 화면.메뉴항목('@qa_user2 신고하기').isVisible(), true);
      await verify('[@qa_user2 님에게 멘션] · [개인 멘션] · [뮤트] · [차단] · [이 게시물을 필터] · [@qa_user2 신고하기] 항목이 노출된다', 멘션 && 개인 && 뮤트 && 차단 && 필터 && 신고, true);
    });

  } finally {
    await 다른계정정리(남);
  }
});
