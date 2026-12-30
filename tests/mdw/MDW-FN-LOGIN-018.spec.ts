import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 관리자이단계인증끄기 } from './helpers/account-admin.helper.js';
import { 이단계인증활성화 } from './helpers/two-factor-enable.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 가상보안키 } from './helpers/security-key.helper.js';
import { 보안키화면 } from './pages/security-keys.page.js';
import { 로그인화면 } from './pages/sign-in.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-018',
  name: '보안 키를 등록한 계정으로 로그인 시 [보안 키 사용] 버튼이 노출되고 "보안 키가 없습니까?" 아래 링크를 선택하면 [이중 인증 코드] 입력칸으로 변경된다',
  precondition: ['보안 키를 등록한 일회용 · 2단계 인증 계정', '가상 보안 키가 연결된 브라우저'],
  params: z.object({
    otpId: z.string().describe('일회용 · 2단계 인증 아이디').optional().meta({ secret: true, account: '일회용 · 2단계 인증' }),
    otpPassword: z.string().describe('일회용 · 2단계 인증 비밀번호').optional().meta({ secret: true, account: '일회용 · 2단계 인증' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    별명: z.string().min(1).max(50).describe('보안 키 별명 — 1자 이상').default('MDW 자동 테스트 키'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 보안키화면(page);
  const 로그인 = new 로그인화면(page);

  try {
    await test.step('2단계 인증을 켠 상태로 로그인', async () => {
      await 로그인하기(page, params.otpId, params.otpPassword);
      const 켬 = await 이단계인증활성화(page, params.otpPassword);
      await 가상보안키(page);
      await verify('2단계 인증이 켜진다', 켬.비밀.length > 0, true, { blocker: true });
    });

    await test.step('보안 키 등록', async () => {
      await 화면.추가화면열기(params.otpPassword);
      await 화면.별명넣고추가(params.별명);
      await verify('"보안 키가 성공적으로 추가되었습니다." 문구가 노출된다', await 화면.알림글(), '보안 키가 성공적으로 추가되었습니다.', { blocker: true });
    });

    await test.step('보안 키를 등록한 계정으로 로그인', async () => {
      await 로그인.쿠키비우고열기();
      await 로그인.로그인하고결과기다리기(params.otpId, params.otpPassword);
      await verify('[보안 키 사용] 버튼이 노출된다', await 로그인.보안키사용.isVisible(), true);
    });

    await test.step('"보안 키가 없습니까?" 아래 링크 선택', async () => {
      await verify('"보안 키가 없습니까?" 문구가 노출된다', await 로그인.보안키없음글(), '보안 키가 없습니까?', { blocker: true });
      await 로그인.코드입력으로변경.click();
      const 칸 = await verify('[이중 인증 코드] 입력칸이 노출된다', await 로그인.이중인증코드.isVisible(), true);
      const 버튼 = await verify('[보안 키 사용] 버튼이 노출되지 않는다', await 로그인.보안키사용.isVisible(), false);
      await verify('[이중 인증 코드] 입력칸으로 변경된다', 칸 && 버튼, true);
    });
  } finally {
    await 관리자이단계인증끄기(page, params.adminId, params.adminPassword, (params.otpId ?? '').split('@')[0] ?? '');
  }
});
