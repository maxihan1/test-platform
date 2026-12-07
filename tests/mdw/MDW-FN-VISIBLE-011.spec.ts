import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-VISIBLE-011',
  name: '작성 상자 공개 범위 [팔로워만] 선택 시 인용 정책이 [나에게만]으로 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('신규 가입 계정으로 로그인 후 [홈] 화면 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 화면.열기();
    await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('작성 상자 공개 범위 [팔로워만] 선택', async () => {
    await 화면.공개범위창열기();
    await 화면.공개범위고르기('팔로워');
    await verify('인용 정책이 [나에게만]으로 표시된다', (await 화면.인용정책선택.innerText()).trim(), '나에게만');
  });
});
