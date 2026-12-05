import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 알림묶음붙이기 } from './helpers/mock.helper.js';
import { 계정글원본 } from './helpers/post-find.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-017',
  name: '중재 경고 알림이 있는 [알림] 화면 진입 시 "중재 경고를 받았습니다" 알림이 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 알림 = new 알림화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('신규 가입 계정으로 로그인', async () => {
      await 신규계정로그인(page, params.adminId, params.adminPassword);
      await 홈.메뉴.그려질때까지();
      await verify('[메인] 메뉴가 노출된다', await 홈.메뉴.메인.isVisible(), true, { blocker: true });
    });

    await test.step('중재 경고 알림이 있는 [알림] 화면 진입', async () => {
      const 글 = await 계정글원본(page, 'minjun_dev', () => true);
      풀기 = await 알림묶음붙이기(page, {
        group_key: 'warning-mdw-fn-noti-017',
        notifications_count: 1,
        type: 'moderation_warning',
        most_recent_notification_id: '9999999999999999',
        page_min_id: '9999999999999999',
        page_max_id: '9999999999999999',
        latest_page_notification_at: new Date().toISOString(),
        sample_account_ids: [],
        moderation_warning: { id: '9999', action: 'none', text: '', status_ids: [], appeal: null, created_at: new Date().toISOString(), target_account: 글['account'] },
      }, 글);
      await 알림.열기();
      const 떴다 = await 알림.알림('중재 경고를 받았습니다').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"중재 경고를 받았습니다" 알림이 표시된다', 떴다, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
