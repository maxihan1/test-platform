import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-EMOJI-005',
  name: '"분류 생성" 입력칸이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 커스텀 에모지 [로컬] 필터 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 커스텀에모지화면(page);

  await test.step('커스텀 에모지 [로컬] 필터 선택', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[로컬] 필터 링크가 노출된다', await 화면.로컬.isVisible(), true, { blocker: true });
    await 화면.로컬열기();
    await verify('"분류 생성" 입력칸이 노출된다', await 화면.분류생성칸.isVisible(), true);
  });
});
