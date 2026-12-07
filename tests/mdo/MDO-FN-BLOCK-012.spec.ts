import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 사용자명규칙화면 } from './pages/username-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-012',
  name: '"/admin/username_blocks" 주소 진입 시 [사용자명 규칙] 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 사용자명규칙화면(page);

  await test.step('"/admin/username_blocks" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[사용자명 규칙] 화면이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '사용자명 규칙');
  });
});
