import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글올리기, 글지우기, 내글지우기 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-MUTE-006',
  name: '알림 숨김 없이 뮤트한 두 번째 사용자가 멘션 시 [알림]에 qa_user2 멘션 알림이 표시된다',
  precondition: ['두 번째 사용자를 알림 숨김 없이 뮤트한 신규 가입 계정'],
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
  const 머리 = 'MDW-FN-MUTE-006 멘션';
  let 둘째: Awaited<ReturnType<typeof 다른계정새창>> | undefined;
  let 글번호: string | undefined;

  try {
    await test.step('신규 가입 계정이 두 번째 사용자를 알림 숨김 없이 뮤트', async () => {
      const 사용자명 = (await 신규계정로그인(page, params.adminId, params.adminPassword)).사용자명;
      await 관계바꾸기(page, 'qa_user2', 'mute', { notifications: false });
      둘째 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      await 내글지우기(둘째, 머리);
      글번호 = (await 글올리기(둘째, `@${사용자명} ${머리}`)).id;
      await verify('두 번째 사용자가 멘션 글을 게시한다', 글번호.length > 0, true, { blocker: true });
    });

    await test.step('두 번째 사용자가 그 계정을 멘션', async () => {
      await 알림.열기();
      await verify('[알림]에 qa_user2 멘션 알림이 표시된다', await 나타났나(알림.알림(머리)), true);
    });
  } finally {
    if (둘째) {
      if (글번호) await 글지우기(둘째, 글번호);
      await 둘째.context().close();
    }
  }
});
