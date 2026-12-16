import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { 가입요청, 이메일확인처리 } from './helpers/account.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { API, 글올리기, 글지우기, 표식 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 걸러진알림화면 } from './pages/notification-requests.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-NOTI-005',
  name: '"알림 요청을 수락할까요?" · "2 개의 요청을 수락하려고 합니다. 계속 진행할까요?" 확인 창이 노출된다',
  precondition: ['신규 계정 2개의 걸러진 알림 요청이 있는 일반 회원 로그인 상태'],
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

async function 선택칸누르기(요청: 걸러진알림화면, 사용자명: string): Promise<void> {
  const 줄 = 요청.요청(사용자명);
  const 상자 = await 줄.boundingBox();
  await 줄.click({ position: { x: 24, y: (상자?.height ?? 60) / 2 } });
}

test(spec, async ({ page, params }) => {
  const 요청 = new 걸러진알림화면(page);
  const 보낸것들: 보낸멘션[] = [];

  try {
    await test.step('일반 회원 로그인 후 신규 계정 2개가 개인 멘션을 보내고 [걸러진 알림] 화면 진입', async () => {
      const [, 첫째, 둘째] = await Promise.all([
        로그인하기(page, params.userId, params.userPassword),
        신규계정창(page, params.adminId, params.adminPassword),
        신규계정창(page, params.adminId, params.adminPassword),
      ]);
      const 나 = (await API(page, 'GET', '/api/v1/accounts/verify_credentials')) as { username: string };
      for (const [차례, 신규] of [첫째, 둘째].entries()) 보낸것들.push(await 멘션보내기(신규, 나.username, `MDW-UI-NOTI-005 개인 멘션 ${String(차례 + 1)}`));
      await 요청생길때까지(page, 보낸것들.map((보낸) => 보낸.사용자명));
      await 요청.열기();
      const 보임 = await Promise.all(보낸것들.map((보낸) => 요청.요청(보낸.사용자명).waitFor({ timeout: 10_000 }).then(() => true, () => false)));
      await verify('신규 계정 2개의 걸러진 알림 요청이 있는 일반 회원 로그인 상태', 보임.every(Boolean), true, { blocker: true });
    });

    await test.step('걸러진 알림 [편집]에서 신규 계정 요청 2건 선택 후 [수락] 선택', async () => {
      await 요청.편집선택();
      for (const 보낸 of 보낸것들) await 선택칸누르기(요청, 보낸.사용자명);
      await 요청.선택한요청메뉴선택(/개의 요청 수락하기/);
      const 제목 = await 요청.확인창.글('알림 요청을 수락할까요?').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 본문 = 제목 && (await 요청.확인창.글('2 개의 요청을 수락하려고 합니다. 계속 진행할까요?').isVisible());
      await verify('"알림 요청을 수락할까요?" · "2 개의 요청을 수락하려고 합니다. 계속 진행할까요?" 확인 창이 노출된다', 본문, true);
      if (제목) await 요청.확인창.버튼('취소').click();
    });
  } finally {
    await 멘션정리(보낸것들);
  }
});
