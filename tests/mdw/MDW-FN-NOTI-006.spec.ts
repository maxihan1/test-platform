import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { 가입요청, 이메일확인처리 } from './helpers/account.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { API, 글올리기, 글지우기, 표식 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 걸러진알림화면 } from './pages/notification-requests.page.js';
import { 알림화면 } from './pages/notifications.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-NOTI-006',
  name: '[걸러진 알림] 배너 선택 후 신규 계정 요청 [수락] 선택 시 걸러진 알림 목록에서 신규 계정 요청이 표시되지 않는다',
  precondition: ['신규 계정 걸러진 알림 요청이 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

interface 보낸멘션 {
  사용자명: string;
  창: Page;
  글번호: string;
}

async function 신규계정창(page: Page, 관리자아이디: string | undefined, 관리자암호: string | undefined): Promise<{ 사용자명: string; 창: Page }> {
  const 계정 = await 가입요청(page);
  await 이메일확인처리(page, 관리자아이디, 관리자암호, 계정.사용자명);
  return { 사용자명: 계정.사용자명, 창: await 다른계정새창(page, 계정.이메일, 계정.암호, true) };
}

async function 멘션보내기(신규: { 사용자명: string; 창: Page }, 받는사람: string, 머리: string): Promise<보낸멘션> {
  const 글 = await 글올리기(신규.창, `@${받는사람} ${표식(머리)}`, { 공개범위: 'direct' });
  return { ...신규, 글번호: 글.id };
}

async function 요청생길때까지(page: Page, 사용자명들: string[]): Promise<boolean> {
  for (let 번 = 0; 번 < 20; 번 += 1) {
    const 요청들 = (await API(page, 'GET', '/api/v1/notifications/requests?limit=80')) as { account: { username: string } }[];
    const 이름들 = new Set(요청들.map((요청) => 요청.account.username));
    if (사용자명들.every((이름) => 이름들.has(이름))) return true;
    await new Promise((끝) => setTimeout(끝, 500));
  }
  return false;
}

async function 멘션정리(보낸것들: 보낸멘션[]): Promise<void> {
  for (const 보낸 of 보낸것들) {
    await 글지우기(보낸.창, 보낸.글번호);
    await 보낸.창.context().close();
  }
}

async function 배너까지알림열기(page: Page, 알림: 알림화면): Promise<void> {
  await page.goto('/notifications');
  await 알림.걸러진배너.waitFor({ timeout: 15_000 }).catch(() => undefined);
}

test(spec, async ({ page, params }) => {
  const 알림 = new 알림화면(page);
  const 요청 = new 걸러진알림화면(page);
  const 보낸것들: 보낸멘션[] = [];
  let 신규 = '';

  try {
    await test.step('일반 회원 로그인 후 신규 계정이 일반 회원에게 개인 멘션', async () => {
      const [, 준비] = await Promise.all([로그인하기(page, params.userId, params.userPassword), 신규계정창(page, params.adminId, params.adminPassword)]);
      const 나 = (await API(page, 'GET', '/api/v1/accounts/verify_credentials')) as { username: string };
      const 보낸 = await 멘션보내기(준비, 나.username, 'MDW-FN-NOTI-006 개인 멘션');
      보낸것들.push(보낸);
      신규 = 보낸.사용자명;
      const 생김 = await 요청생길때까지(page, [신규]);
      await 배너까지알림열기(page, 알림);
      await verify('신규 계정 걸러진 알림 요청이 있는 일반 회원 로그인 상태', 생김 && (await 알림.걸러진배너.isVisible()), true, { blocker: true });
    });

    await test.step('[걸러진 알림] 배너 선택 후 신규 계정 요청 [수락] 선택', async () => {
      await 알림.걸러진배너선택();
      const 있음 = await 요청.요청(신규).waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('걸러진 알림 목록에 신규 계정 요청이 노출된다', 있음, true, { blocker: true });
      await 요청.요청메뉴선택(신규, '수락');
      const 사라짐 = await 요청.요청(신규).waitFor({ state: 'detached', timeout: 10_000 }).then(() => true, () => false);
      await verify('걸러진 알림 목록에서 신규 계정 요청이 표시되지 않는다', 사라짐, true);
    });
  } finally {
    await 멘션정리(보낸것들);
  }
});
