import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 가져오기화면 } from './pages/imports.page.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-IMPORT-003',
  name: '/settings/imports 20MB 팔로잉 CSV 업로드 시 "파일이 너무 큼" 문구가 노출되지 않는다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    바이트: z.number().int().describe('올릴 CSV 크기(바이트) — 1~20,971,520').default(20971520),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 화면 = new 가져오기화면(page);
  const 크기파일 = (바이트: number): { name: string; mimeType: string; buffer: Buffer } => {
    const 머리 = 'Account address,Show boosts,Notify on new posts,Languages\n';
    const 줄 = 'minjun_dev@mastodon.maxihan.com,true,false,'.padEnd(2047, 'x') + '\n';
    const 본문 = (머리 + 줄.repeat(Math.ceil(바이트 / 줄.length))).slice(0, 바이트);
    return { name: 'big.csv', mimeType: 'text/csv', buffer: Buffer.from(본문) };
  };

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정으로 로그인된다', 웹.경로().startsWith('/auth/'), false, { blocker: true });
  });

  await test.step('/settings/imports 진입', async () => {
    await 화면.열기();
    await verify('[업로드]가 노출된다', await 화면.업로드.isVisible(), true, { blocker: true });
  });

  await test.step('20MB 팔로잉 CSV 업로드', async () => {
    await 화면.올리고결과기다리기('following', 크기파일(params.바이트));
    await verify('"파일이 너무 큼" 문구가 노출되지 않는다', await 화면.알림('파일이 너무 큼').isVisible(), false);
  });
});
