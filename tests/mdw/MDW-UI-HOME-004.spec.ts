import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 시작하기화면 } from './pages/start.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-HOME-004',
  name: '[내 프로필을 발견 가능하도록 설정] 스위치가 켜진 상태로 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 시작 = new 시작하기화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 홈.메뉴.그려질때까지();
    await verify('[메인] 메뉴가 노출된다', await 홈.메뉴.메인.isVisible(), true, { blocker: true });
  });

  await test.step('시작하기 [프로필 설정] 화면 진입', async () => {
    await 시작.프로필설정열기();
    await verify('[내 프로필을 발견 가능하도록 설정] 스위치가 켜진 상태로 노출된다', await 시작.발견가능.isChecked(), true);
  });
});
