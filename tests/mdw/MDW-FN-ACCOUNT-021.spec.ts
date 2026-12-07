import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관리자이단계인증끄기 } from './helpers/account-admin.helper.js';
import { 이단계인증켜기 } from './helpers/two-factor.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import { 로그인화면 } from './pages/sign-in.page.js';
import { 이단계인증화면 } from './pages/two-factor.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-021',
  name: '[복구 코드 생성] 후 이전 복구 코드로 로그인 시 "2단계 인증 코드가 올바르지 않습니다" 문구가 노출된다',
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
  const 화면 = new 이단계인증화면(page);
  const 로그인 = new 로그인화면(page);
  let 이전코드: string[] = [];

  try {
    await test.step('일회용 · 2단계 인증 계정 로그인', async () => {
      await 화면으로로그인(page, params.otpId, params.otpPassword);
    });

    await test.step('2단계 인증 켜기', async () => {
      const 켬 = await 이단계인증켜기(page, params.otpPassword);
      이전코드 = 켬.복구코드;
      await verify('복구 코드가 발급된다', 이전코드.length > 0, true, { blocker: true });
    });

    await test.step('[복구 코드 생성] 후 이전 복구 코드로 로그인', async () => {
      await 화면.방법화면열기();
      await 화면.복구코드생성누르기(params.otpPassword);
      await 로그인.쿠키비우고열기();
      await 로그인.로그인하고결과기다리기(params.otpId, params.otpPassword);
      await 로그인.이중인증입력(이전코드[0] ?? '');
      await verify('"2단계 인증 코드가 올바르지 않습니다" 문구가 노출된다', await 로그인.문구('2단계 인증 코드가 올바르지 않습니다').isVisible(), true);
    });
  } finally {
    await 관리자이단계인증끄기(page, params.adminId, params.adminPassword, (params.otpId ?? '').split('@')[0] ?? '');
  }
});
