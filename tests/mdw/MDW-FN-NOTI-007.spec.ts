import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';
import { type 새계정, 신규계정로그인 } from './helpers/account.helper.js';
import { 글올리기, 글지우기, 표식 } from './helpers/api.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 다시열며기다리기 } from './helpers/wait.helper.js';
import { 걸러진알림화면 } from './pages/notification-requests.page.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-007',
  name: '걸러진 알림 요청 [지우기] 선택 시 걸러진 알림 목록에서 그 요청이 표시되지 않는다',
  precondition: ['걸러진 알림 요청이 있는 신규 가입 계정 로그인 상태'],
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
  const 요청 = new 걸러진알림화면(page);
  const 머리 = 'MDW-FN-NOTI-007 걸러진 멘션';
  let 계정: 새계정 | undefined;
  let 창: Page | undefined;
  let 글번호 = '';

  try {
    await test.step('신규 가입 계정으로 로그인 후 내가 팔로우하지 않는 사람 조건을 필터로 설정', async () => {
      계정 = await 신규계정로그인(page, params.adminId, params.adminPassword);
      await 알림.열기();
      await 알림.설정열기();
      await 알림.조건선택('내가 팔로우하지 않는 사람들', '필터');
      await verify('내가 팔로우하지 않는 사람 조건이 필터로 표시된다', await 알림.조건버튼('내가 팔로우하지 않는 사람들').innerText(), '필터', { blocker: true });
    });

    await test.step('두 번째 사용자가 그 계정을 멘션해 걸러진 알림 요청 생성', async () => {
      if (!계정) throw new Error('신규 가입 계정이 없다');
      창 = await 다른계정새창(page, params.user2Id, params.user2Password, true);
      글번호 = (await 글올리기(창, `@${계정.사용자명} ${표식(머리)}`)).id;
      const 생김 = await 다시열며기다리기(() => 요청.열기(), 요청.요청('qa_user2'), 8);
      await verify('걸러진 알림 목록에 qa_user2 요청이 표시된다', 생김, true, { blocker: true });
    });

    await test.step('걸러진 알림 요청 [지우기] 선택', async () => {
      await 요청.요청지우기('qa_user2');
      const 사라짐 = await 요청.요청('qa_user2').waitFor({ state: 'detached', timeout: 10_000 }).then(() => true, () => false);
      await verify('걸러진 알림 목록에서 그 요청이 표시되지 않는다', 사라짐, true);
    });
  } finally {
    if (창) {
      if (글번호) await 글지우기(창, 글번호);
      await 창.context().close();
    }
  }
});
