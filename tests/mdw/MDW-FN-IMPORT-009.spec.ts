import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 가져오기화면 } from './pages/imports.page.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-IMPORT-009',
  name: '/settings/imports 필터 JSON 파일을 팔로잉 유형으로 업로드 시 "호환되지 않는 가져오기 유형을 선택함" 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 가져오기화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('/settings/imports 진입', async () => {
    await 화면.열기();
    await verify('[업로드]가 노출된다', await 화면.업로드.isVisible(), true, { blocker: true });
  });

  await test.step('필터 JSON 파일을 팔로잉 유형으로 업로드', async () => {
    await 화면.올리고결과기다리기('following', { name: 'filters.json', mimeType: 'application/json', buffer: Buffer.from('[{"title":"tcfilter","keywords":["tc"]}]') });
    await verify('"호환되지 않는 가져오기 유형을 선택함" 문구가 노출된다', await 화면.알림('호환되지 않는 가져오기 유형을 선택함').isVisible(), true);
  });
});
