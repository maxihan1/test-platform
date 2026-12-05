import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 가져오기화면 } from './pages/imports.page.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-IMPORT-001',
  name: '/settings/imports 팔로잉 목록 CSV 업로드 시 "개의 계정을 팔로우하려고 합니다" 미리보기와 [확인]이 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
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

  await test.step('팔로잉 목록 CSV 업로드', async () => {
    await 화면.올리고결과기다리기('following', { name: 'following.csv', mimeType: 'text/csv', buffer: Buffer.from('Account address,Show boosts,Notify on new posts,Languages\nminjun_dev@mastodon.maxihan.com,true,false,\n') });
    const 미리보기 = await verify('"개의 계정을 팔로우하려고 합니다" 미리보기가 노출된다', await 화면.문구('개의 계정을 팔로우하려고 합니다').isVisible(), true);
    const 확인 = await verify('[확인]이 노출된다', await 화면.확인.isVisible(), true);
    await verify('"개의 계정을 팔로우하려고 합니다" 미리보기와 [확인]이 노출된다', 미리보기 && 확인, true);
  });
});
