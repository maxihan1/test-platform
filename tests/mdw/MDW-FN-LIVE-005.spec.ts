import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { 글올리기, 글지우기, 내글지우기, 표식 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 시작상태바꾸기 } from './helpers/mock.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIVE-005',
  name: '느린 모드에서 두 번째 사용자 공개 글 게시 시 목록 위에 "1 개의 새 항목" 버튼이 노출된다',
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
  const 화면 = new 실시간피드화면(page);
  const 머리 = 'MDW-FN-LIVE-005 새 글';
  let 창: Page | undefined;
  let 글번호 = '';
  let 내용 = '';
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 느린 모드로 [실시간 피드] 화면 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      풀기 = await 시작상태바꾸기(page, { use_pending_items: true });
      await 화면.열기();
      await verify('[실시간 피드] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    });

    await test.step('느린 모드에서 두 번째 사용자 공개 글 게시', async () => {
      창 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      await 내글지우기(창, 머리);
      내용 = 표식(머리);
      글번호 = (await 글올리기(창, 내용)).id;
      const 떴다 = await 화면.새항목('1 개의 새 항목').waitFor({ timeout: 15_000 }).then(() => true, () => false);
      await verify('목록 위에 "1 개의 새 항목" 버튼이 노출된다', 떴다, true);
    });
  } finally {
    if (창) {
      if (글번호) await 글지우기(창, 글번호);
      await 창.context().close();
    }
    if (풀기) await 풀기();
  }
});
