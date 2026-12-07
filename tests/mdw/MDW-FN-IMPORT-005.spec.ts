import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 가져오기화면 } from './pages/imports.page.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-IMPORT-005',
  name: '/settings/imports 19,999행 팔로잉 CSV 업로드 시 "20000개 이상의 열을 포함합니다" 문구가 노출되지 않는다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    줄수: z.number().int().describe('CSV 계정 줄 수 — 1~19,999줄').default(19999),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 가져오기화면(page);
  const 줄파일 = (줄수: number): { name: string; mimeType: string; buffer: Buffer } => {
    const 줄들 = Array.from({ length: 줄수 }, (_, 번) => `tc_row${String(번)}@mastodon.maxihan.com,true,false,`);
    return { name: 'rows.csv', mimeType: 'text/csv', buffer: Buffer.from(['Account address,Show boosts,Notify on new posts,Languages', ...줄들].join('\n') + '\n') };
  };

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('/settings/imports 진입', async () => {
    await 화면.열기();
    await verify('[업로드]가 노출된다', await 화면.업로드.isVisible(), true, { blocker: true });
  });

  await test.step('19,999행 팔로잉 CSV 업로드', async () => {
    await 화면.올리고결과기다리기('following', 줄파일(params.줄수));
    await verify('"20000개 이상의 열을 포함합니다" 문구가 노출되지 않는다', await 화면.알림('20000개 이상의 열을 포함합니다').isVisible(), false);
  });
});
