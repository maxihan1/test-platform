import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PREF-008',
  name: '작성 상자 진입 시 인용 정책이 [나에게만]으로 표시된다',
  precondition: ['인용 기본값을 나만으로 저장한 신규 가입 계정 로그인 상태'],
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

  await test.step('인용 기본값 나만 저장', async () => {
    await 설정.열기('게시물 기본설정');
    await 설정.고르기('인용할 수 있는 사람', '나만');
    await 설정.저장하기();
    await verify('인용 기본값이 나만으로 저장된다', await 설정.선택값('인용할 수 있는 사람'), '나만', { blocker: true });
  });

  await test.step('작성 상자 진입', async () => {
    await 웹.홈열기();
    await verify('인용 정책이 [나에게만]으로 표시된다', await 웹.인용정책읽기(), '나에게만');
  });
});
