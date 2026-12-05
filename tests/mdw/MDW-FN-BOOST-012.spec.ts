import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 부스트취소, 부스트하기 } from './helpers/post-data.helper.js';
import { 계정글고르기 } from './helpers/post-find.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import type { Page } from '@playwright/test';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-BOOST-012',
  name: '두 번째 사용자가 qa_user1 이 팔로우한 사람 글 부스트 시 [홈]에 "qa_user2 님이 부스트했습니다" 글이 표시된다',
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
  let 둘째: Page | undefined;
  let 글번호 = '';
  let 글자 = '';

  try {
    await test.step('일반 회원이 팔로우한 사람 글 찾기', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      const 글 = await 계정글고르기(page, 'daily_woo', (g) => g.visibility === 'public' && g.in_reply_to_id === null);
      글번호 = 글?.id ?? '';
      글자 = (글?.content ?? '').replace(/^<p>/, '').split('<')[0]?.split('&')[0]?.trim().slice(0, 20) ?? '';
      await verify('일반 회원이 팔로우한 사람 글이 조회된다', 글번호 !== '' && 글자 !== '', true, { blocker: true });
    });

    await test.step('두 번째 사용자가 qa_user1 이 팔로우한 사람 글 부스트', async () => {
      둘째 = await 다른계정새창(page, params.user2Id, params.user2Password);
      await 부스트하기(둘째, 글번호);
      await 화면.열기();
      const 보임 = await 화면.홈글카드문구(글자, 'qa_user2 님이 부스트했습니다').waitFor({ timeout: 15_000 }).then(() => true, () => false);
      await verify('[홈]에 "qa_user2 님이 부스트했습니다" 글이 표시된다', 보임, true);
    });
  } finally {
    if (둘째 && 글번호) await 부스트취소(둘째, 글번호);
    if (둘째) await 둘째.context().close();
  }
});
