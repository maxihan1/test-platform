import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PREF-001',
  name: '중재 이메일 알림 구획에 "새 신고가 접수되었을 때" 항목이 노출된다',
  precondition: ['관리자 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 설정 = new 환경설정화면(page);

  await test.step('관리자 로그인', async () => {
    await 로그인하기(page, params.adminId, params.adminPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('환경설정 [알림] 화면 진입', async () => {
    await 설정.열기('이메일 알림');
    await verify('중재 이메일 알림 구획에 "새 신고가 접수되었을 때" 항목이 노출된다', await 설정.확인칸('새 신고가 접수되었을 때').isVisible(), true);
  });
});
