import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { 가입요청, 이메일확인처리 } from './helpers/account.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { API, 글올리기, 글지우기, 표식 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 나타났나, 한도안에생겼나 } from './helpers/wait.helper.js';
import { 걸러진알림화면 } from './pages/notification-requests.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-RELATION-007',
  name: '걸러진 알림 화면 진입 시 신규 계정 알림이 걸러진 알림 목록에 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

async function 요청왔나(page: Page, 사용자명: string): Promise<boolean> {
  const 요청들 = (await API(page, 'GET', '/api/v1/notifications/requests?limit=80')) as { account: { username: string } }[];
  return 요청들.some((요청) => 요청.account.username === 사용자명);
}

test(spec, async ({ page, params }) => {
  const 걸러진 = new 걸러진알림화면(page);
  let 신규 = '';
  let 신규창: Page | undefined;
  let 글번호 = '';

  try {
    await test.step('일반 회원 로그인 후 신규 계정이 일반 회원에게 개인 멘션', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      const 나 = (await API(page, 'GET', '/api/v1/accounts/verify_credentials')) as { username: string };
      const 계정 = await 가입요청(page);
      신규 = 계정.사용자명;
      await 이메일확인처리(page, params.adminId, params.adminPassword, 신규);
      신규창 = await 다른계정새창(page, 계정.이메일, 계정.암호, true);
      글번호 = (await 글올리기(신규창, `@${나.username} ${표식('MDW-FN-RELATION-007 개인 멘션')}`, { 공개범위: 'direct' })).id;
      await verify('신규 계정의 걸러진 알림 요청이 만들어진다', await 한도안에생겼나(() => 요청왔나(page, 신규), 10), true, { blocker: true });
    });

    await test.step('걸러진 알림 화면 진입', async () => {
      await 걸러진.열기();
      await verify('신규 계정 알림이 걸러진 알림 목록에 표시된다', await 나타났나(걸러진.요청(신규)), true);
    });
  } finally {
    if (신규창) {
      if (글번호) await 글지우기(신규창, 글번호);
      await 신규창.context().close();
    }
  }
});
