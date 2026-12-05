import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 가입이름, 이메일확인처리 } from './helpers/account.helper.js';
import { 화면으로로그인 } from './helpers/login.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 계정설정화면 } from './pages/account-edit.page.js';
import { 가입화면 } from './pages/sign-up.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LOGIN-013',
  name: '[가입] 화면에서 가입 시 가입한 계정이 승인 대기 상태가 된다',
  precondition: ['운영툴 가입 규칙에 걸리는 가입 정보'],
  held: '보류 — 운영툴 가입 규칙을 변경하면 같은 서버의 다른 가입이 막힌다',
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 가입 = new 가입화면(page);
  const 계정설정 = new 계정설정화면(page);
  const 이름 = 가입이름();
  const 암호 = 'Tc1!signup-ok';

  await test.step('[가입] 화면 진입', async () => {
    await 한국어화면(page);
    await 가입.열기();
    await verify('[가입] 화면이 노출된다', await 가입.등록하기.isVisible(), true, { blocker: true });
  });

  await test.step('[가입] 화면에서 가입', async () => {
    await 가입.기다렸다등록({ 사용자명: 이름, 이메일: `${이름}@maxihan.com`, 암호, 암호확인: 암호, 동의: true });
    await 이메일확인처리(page, params.adminId, params.adminPassword, 이름);
    await 화면으로로그인(page, `${이름}@maxihan.com`, 암호);
    const 떴다 = await 계정설정.제목.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('가입한 계정이 승인 대기 상태가 된다', 떴다 && (await 계정설정.문구('당신의 가입 신청은 스태프의 검사를 위해 대기 중입니다.').isVisible()), true);
  });
});
