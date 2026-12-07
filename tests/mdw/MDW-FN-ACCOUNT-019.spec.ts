import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관리자이단계인증끄기 } from './helpers/account-admin.helper.js';
import { 이단계인증끄기, 일회용코드 } from './helpers/two-factor.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import { 이단계인증화면 } from './pages/two-factor.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-019',
  name: '2단계 인증 화면 맞는 코드 입력 후 [활성화] 선택 시 "2단계 인증이 활성화 되었습니다" 문구와 복구 코드가 노출된다',
  precondition: ['2단계 인증이 꺼진 일회용 · 2단계 인증 계정 로그인 상태'],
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
  let 비밀 = '';

  try {
    await test.step('일회용 · 2단계 인증 계정 로그인', async () => {
      await 화면으로로그인(page, params.otpId, params.otpPassword);
    });

    await test.step('2단계 인증 끄기', async () => {
      await 이단계인증끄기(page, params.otpPassword);
      await 화면.열기();
      await verify('[설정]이 노출된다', await 화면.설정.isVisible(), true, { blocker: true });
    });

    await test.step('맞는 코드 입력 후 [활성화] 선택', async () => {
      await 화면.설정누르기(params.otpPassword);
      비밀 = await 화면.비밀읽기();
      await 화면.활성화누르기(await 일회용코드(비밀));
      const 문구 = await verify('"2단계 인증이 활성화 되었습니다" 문구가 노출된다', await 화면.알림('2단계 인증이 활성화 되었습니다').isVisible(), true);
      const 복구 = await verify('복구 코드가 노출된다', await 화면.복구코드들.first().isVisible(), true);
      await verify('"2단계 인증이 활성화 되었습니다" 문구와 복구 코드가 노출된다', 문구 && 복구, true);
    });
  } finally {
    await 관리자이단계인증끄기(page, params.adminId, params.adminPassword, (params.otpId ?? '').split('@')[0] ?? '');
  }
});
