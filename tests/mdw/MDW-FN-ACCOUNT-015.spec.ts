import { defineCase, test, verify } from '@platform/kit';
import type { Page } from '@playwright/test';
import { z } from 'zod';

import { 관리자이단계인증끄기 } from './helpers/account-admin.helper.js';
import { 다른계정새창 } from './helpers/account-window.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 이단계인증활성화 } from './helpers/two-factor-enable.helper.js';
import { 인증이력화면 } from './pages/login-activities.page.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-015',
  name: '/settings/login_activities 진입 시 "실패한 로그인 시도" 줄이 표시된다',
  precondition: ['2단계 인증 코드를 한 번 틀린 일회용 · 2단계 인증 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    otpId: z.string().describe('일회용 · 2단계 인증 아이디').optional().meta({ secret: true, account: '일회용 · 2단계 인증' }),
    otpPassword: z.string().describe('일회용 · 2단계 인증 비밀번호').optional().meta({ secret: true, account: '일회용 · 2단계 인증' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 로그인 = new 로그인화면(page);
  let 창: Page | undefined;

  try {
    await test.step('일회용 · 2단계 인증 계정 로그인 후 2단계 인증 켜기', async () => {
      창 = await 다른계정새창(page, params.otpId, params.otpPassword);
      await 이단계인증활성화(창, params.otpPassword);
    });

    await test.step('암호는 맞게 넣고 2단계 인증 코드 한 번 틀리기', async () => {
      await 한국어화면(page);
      await 로그인.열기();
      await 로그인.로그인하고결과기다리기(params.otpId, params.otpPassword);
      await 로그인.이중인증입력('000000');
      const 틀림 = await 로그인.문구('2단계 인증 코드가 올바르지 않습니다').isVisible();
      await verify('2단계 인증 코드를 한 번 틀린 일회용 · 2단계 인증 계정 로그인 상태', 틀림, true, { blocker: true });
    });

    await test.step('/settings/login_activities 진입', async () => {
      if (!창) throw new Error('일회용 · 2단계 인증 계정 창이 없다');
      const 화면 = new 인증이력화면(창);
      await 화면.열기();
      await verify('"실패한 로그인 시도" 줄이 표시된다', await 화면.줄('실패한 로그인 시도').isVisible(), true);
    });
  } finally {
    if (창) await 창.context().close();
    await 관리자이단계인증끄기(page, params.adminId, params.adminPassword, (params.otpId ?? '').split('@')[0] ?? '');
  }
});
