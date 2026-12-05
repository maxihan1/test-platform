import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { type 새계정, 신규계정로그인 } from './helpers/account.helper.js';
import { 글지우기 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 다시열며기다리기 } from './helpers/wait.helper.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-012',
  name: '두 번째 사용자가 그 계정 팔로우 시 [알림]에 "qa_user2 님이 나를 팔로우했습니다" 알림이 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);
  let 계정: 새계정 | undefined;
  let 창: Page | undefined;
  let 글번호 = '';
  let 남은글 = '';

  try {
    await test.step('신규 가입 계정으로 로그인', async () => {
      계정 = await 신규계정로그인(page, params.adminId, params.adminPassword);

      await 알림.열기();
      await verify('[알림] 화면 제목이 노출된다', await 알림.제목.isVisible(), true, { blocker: true });
    });

    await test.step('두 번째 사용자가 그 계정 팔로우', async () => {
      if (!계정) throw new Error('신규 가입 계정이 없다');
      창 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      const 프로필 = new 프로필동작화면(창);
      await 프로필.열기(계정.사용자명);
      await 프로필.팔로우.waitFor();
      await 프로필.팔로우.click();
      const 보임 = await 다시열며기다리기(() => 알림.열기(), 알림.알림('qa_user2 님이 나를 팔로우했습니다'), 12);
      await verify('[알림]에 "qa_user2 님이 나를 팔로우했습니다" 알림이 표시된다', 보임, true);
    });
  } finally {
    if (창) {
      if (글번호) await 글지우기(창, 글번호);
      await 창.context().close();
    }
    if (남은글) await 글지우기(page, 남은글);
  }
});
