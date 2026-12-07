import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PREF-002',
  name: '환경설정 [외관] 화면 진입 시 "인터페이스 언어" 한국어 · "시간대" "(GMT+00:00) UTC"가 기본값으로 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 설정 = new 환경설정화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('환경설정 [외관] 화면 진입', async () => {
    await 설정.열기('외관');
    const 언어 = await verify('"인터페이스 언어"가 한국어로 표시된다', await 설정.선택값('인터페이스 언어'), '한국어');
    const 시간대 = await verify('"시간대"가 "(GMT+00:00) UTC"로 표시된다', await 설정.선택값('시간대'), '(GMT+00:00) UTC');
    await verify('"인터페이스 언어" 한국어 · "시간대" "(GMT+00:00) UTC"가 기본값으로 표시된다', 언어 && 시간대, true);
  });
});
