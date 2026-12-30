import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 이단계인증끄기 } from './helpers/two-factor.helper.js';
import { 이단계인증활성화 } from './helpers/two-factor-enable.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 가상보안키 } from './helpers/security-key.helper.js';
import { 보안키화면 } from './pages/security-keys.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ACCOUNT-031',
  name: '[보안 키 추가] 화면 별명 입력 후 [보안 키 추가] 선택 시 "보안 키가 성공적으로 추가되었습니다." 문구가 노출되고 보안 키 목록에 별명이 표시된다',
  precondition: ['2단계 인증을 켠 일회용 · 2단계 인증 계정 로그인 상태', '가상 보안 키가 연결된 브라우저'],
  params: z.object({
    otpId: z.string().describe('일회용 · 2단계 인증 아이디').optional().meta({ secret: true, account: '일회용 · 2단계 인증' }),
    otpPassword: z.string().describe('일회용 · 2단계 인증 비밀번호').optional().meta({ secret: true, account: '일회용 · 2단계 인증' }),
    별명: z.string().min(1).max(50).describe('보안 키 별명 — 1자 이상').default('MDW 자동 테스트 키'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 보안키화면(page);

  try {
    await test.step('2단계 인증을 켠 상태로 로그인', async () => {
      await 로그인하기(page, params.otpId, params.otpPassword);
      const 켬 = await 이단계인증활성화(page, params.otpPassword);
      await 가상보안키(page);
      await verify('2단계 인증이 켜진다', 켬.비밀.length > 0, true, { blocker: true });
    });

    await test.step('별명 입력 후 [보안 키 추가] 선택', async () => {
      await 화면.추가화면열기(params.otpPassword);
      await 화면.별명넣고추가(params.별명);
      const 문구 = await verify('"보안 키가 성공적으로 추가되었습니다." 문구가 노출된다', await 화면.알림글(), '보안 키가 성공적으로 추가되었습니다.');
      await 화면.목록열기(params.otpPassword);
      const 줄 = await verify('보안 키 목록에 별명이 표시된다', await 화면.줄(params.별명).isVisible(), true);
      await verify('"보안 키가 성공적으로 추가되었습니다." 문구가 노출되고 보안 키 목록에 별명이 표시된다', 문구 && 줄, true);
    });
  } finally {
    await 이단계인증끄기(page, params.otpPassword);
  }
});
