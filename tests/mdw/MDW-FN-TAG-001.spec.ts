import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-TAG-001',
  name: '#카페 해시태그 화면 [해시태그 팔로우] 선택 시 버튼이 [해시태그 팔로우 해제]로 변경된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 해시태그화면(page);

  await test.step('신규 가입 계정으로 로그인 후 #카페 해시태그 화면 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 화면.열기('카페');
    await 화면.머리그려질때까지('카페');
    await verify('#카페 머리말이 노출된다', await 화면.머리('카페').isVisible(), true, { blocker: true });
  });

  await test.step('#카페 해시태그 화면 [해시태그 팔로우] 선택', async () => {
    await 화면.팔로우선택();
    const 바뀜 = await 화면.팔로우해제.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('버튼이 [해시태그 팔로우 해제]로 변경된다', 바뀜, true);
  });
});
