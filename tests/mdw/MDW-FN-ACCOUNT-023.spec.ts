import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관리자이단계인증끄기 } from './helpers/account-admin.helper.js';
import { 이단계인증활성화 } from './helpers/two-factor-enable.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import { 이단계인증화면 } from './pages/two-factor.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-023',
  name: '2단계 인증 화면 진입 시 [비활성화]가 노출된다',
  precondition: ['2단계 인증을 켠 일회용 · 2단계 인증 계정 로그인 상태'],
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
  const 화면 = new 이단계인증화면(page);

  try {
    await test.step('일회용 · 2단계 인증 계정 로그인', async () => {
      await 화면으로로그인(page, params.otpId, params.otpPassword);
    });

    await test.step('2단계 인증 켜기', async () => {
      await 이단계인증활성화(page, params.otpPassword);
      await 화면.방법화면열기();
      await verify('2단계 인증이 켜진다', await 화면.비활성화.isVisible(), true, { blocker: true });
    });

    await test.step('2단계 인증 화면 진입', async () => {
      await 화면.방법화면열기();
      await verify('"2단계 인증이 활성화 되어 있습니다"가 노출된다', await 화면.문구('2단계 인증이 활성화 되어 있습니다').isVisible(), true);
      await verify('[복구 코드 생성]이 노출된다', await 화면.복구코드생성.isVisible(), true);
      await verify('[비활성화]가 노출된다', await 화면.비활성화.isVisible(), true);
    });
  } finally {
    await 관리자이단계인증끄기(page, params.adminId, params.adminPassword, (params.otpId ?? '').split('@')[0] ?? '');
  }
});
