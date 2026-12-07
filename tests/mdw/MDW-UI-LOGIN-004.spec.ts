import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { 관리자이단계인증끄기 } from './helpers/account-admin.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 이단계인증켜기 } from './helpers/two-factor.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LOGIN-004',
  name: '[이중 인증 코드] 입력칸 · [로그인] 버튼과 힌트 "휴대전화에서 생성된 이중 인증 코드를 입력하거나, 복구 코드 중 하나를 사용하세요:"가 노출된다',
  precondition: ['2단계 인증을 켠 일회용 · 2단계 인증 계정'],
  params: z.object({
    otpId: z.string().describe('일회용 · 2단계 인증 아이디').optional().meta({ secret: true, account: '일회용 · 2단계 인증' }),
    otpPassword: z.string().describe('일회용 · 2단계 인증 비밀번호').optional().meta({ secret: true, account: '일회용 · 2단계 인증' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 로그인화면(page);
  let 창: Page | undefined;

  try {
    await test.step('2단계 인증 켜기', async () => {
      창 = await 다른계정새창(page, params.otpId, params.otpPassword);
      const 켬 = await 이단계인증켜기(창, params.otpPassword);
      await verify('2단계 인증이 켜진다', 켬.비밀.length > 0, true, { blocker: true });
    });

    await test.step('[로그인] 화면 진입', async () => {
      await 한국어화면(page);
      await 화면.열기();
      await verify('[로그인] 화면이 노출된다', await 화면.로그인.isVisible(), true, { blocker: true });
    });

    await test.step('이메일 · 암호 입력 후 [로그인] 버튼 선택', async () => {
      await 화면.로그인하고결과기다리기(params.otpId, params.otpPassword);
      const 칸 = await verify('[이중 인증 코드] 입력칸이 노출된다', await 화면.이중인증코드.isVisible(), true);
      const 버튼 = await verify('[로그인] 버튼이 노출된다', await 화면.로그인.isVisible(), true);
      const 힌트 = await verify('힌트 "휴대전화에서 생성된 이중 인증 코드를 입력하거나, 복구 코드 중 하나를 사용하세요:"가 노출된다', await 화면.문구('휴대전화에서 생성된 이중 인증 코드를 입력하거나, 복구 코드 중 하나를 사용하세요:').isVisible(), true);
      await verify('[이중 인증 코드] 입력칸 · [로그인] 버튼과 힌트 "휴대전화에서 생성된 이중 인증 코드를 입력하거나, 복구 코드 중 하나를 사용하세요:"가 노출된다', 칸 && 버튼 && 힌트, true);
    });
  } finally {
    if (창) await 창.context().close();
    await 관리자이단계인증끄기(page, params.adminId, params.adminPassword, (params.otpId ?? '').split('@')[0] ?? '');
  }
});
