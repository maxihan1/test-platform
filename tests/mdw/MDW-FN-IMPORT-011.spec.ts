import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 내보내기화면 } from './pages/export.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-IMPORT-011',
  name: '[아카이브 요청하기] 선택 시 "아카이브를 컴파일 중..." 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 내보내기화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('/settings/export 진입', async () => {
    await 화면.열기();
    await verify('[아카이브 요청하기]가 노출된다', await 화면.아카이브요청.isVisible(), true, { blocker: true });
  });

  await test.step('[아카이브 요청하기] 선택', async () => {
    await 화면.아카이브요청누르기();
    await verify('"아카이브를 컴파일 중..." 문구가 노출된다', await 화면.알림('아카이브를 컴파일 중...').isVisible(), true);
  });
});
