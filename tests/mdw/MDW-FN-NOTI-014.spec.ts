import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { type 새계정, 신규계정로그인 } from './helpers/account.helper.js';
import { API, 계정번호, 글올리기, 글지우기, 표식 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-014',
  name: '두 번째 사용자가 그 계정에 개인 멘션 시 [알림]에 qa_user2 가 보낸 "개인 멘션" 라벨 알림이 표시된다',
  precondition: ['qa_user2 를 팔로우한 신규 가입 계정 로그인 상태'],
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

  try {
    await test.step('신규 가입 계정으로 로그인 후 qa_user2 팔로우', async () => {
      계정 = await 신규계정로그인(page, params.adminId, params.adminPassword);

      const 관계 = (await API(page, 'POST', `/api/v1/accounts/${await 계정번호(page, 'qa_user2')}/follow`)) as { following: boolean };
      await verify('신규 가입 계정이 qa_user2 를 팔로우한다', 관계.following, true, { blocker: true });
      await 알림.열기();
      await verify('[알림] 화면 제목이 노출된다', await 알림.제목.isVisible(), true, { blocker: true });
    });

    await test.step('두 번째 사용자가 그 계정에 개인 멘션', async () => {
      if (!계정) throw new Error('신규 가입 계정이 없다');
      창 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      const 내용 = 표식('MDW-FN-NOTI-014');
      글번호 = (await 글올리기(창, `@${계정.사용자명} ${내용}`, { 공개범위: 'direct' })).id;
      const 보임 = await 알림.알림(내용).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 멘션 = await verify('알림을 보낸 사람으로 qa_user2 가 표시된다', 보임 && (await 알림.알림글(내용, /qa_user2/).isVisible()), true);
      const 라벨 = await verify('"개인 멘션" 라벨이 붙는다', await 알림.알림글(내용, '개인 멘션').isVisible(), true);
      await verify('[알림]에 qa_user2 가 보낸 "개인 멘션" 라벨 알림이 표시된다', 멘션 && 라벨, true);
    });
  } finally {
    if (창) {
      if (글번호) await 글지우기(창, 글번호);
      await 창.context().close();
    }
  }
});
