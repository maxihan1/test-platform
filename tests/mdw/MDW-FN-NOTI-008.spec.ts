import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { 글올리기, 글지우기, 내글지우기, type 올린글, 표식 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-008',
  name: '알림 목록 글의 좋아요 버튼 선택 시 그 글의 좋아요가 표시된다',
  precondition: ['멘션 알림이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);
  const 머리 = 'MDW-FN-NOTI-008 멘션';
  let 창: Page | undefined;
  let 글: 올린글 | undefined;
  let 내용 = '';

  try {
    await test.step('일반 회원 로그인 후 두 번째 사용자 멘션 알림 생성', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 알림.열기();
      창 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      await 내글지우기(창, 머리);
      내용 = 표식(머리);
      글 = await 글올리기(창, `@qa_user1 ${내용}`);
      const 보임 = await 알림.알림(내용).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('멘션 알림이 [알림] 목록에 표시된다', 보임, true, { blocker: true });
    });

    await test.step('알림 목록 글의 좋아요 버튼 선택', async () => {
      await 알림.알림버튼(내용, '좋아요').click();
      const 표시 = await 알림.알림버튼(내용, '즐겨찾기에서 제거').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('그 글의 좋아요가 표시된다', 표시, true);
    });
  } finally {
    if (창) {
      if (글) await 글지우기(창, 글.id);
      await 창.context().close();
    }
  }
});
