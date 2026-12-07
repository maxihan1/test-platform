import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버규칙화면 } from './pages/rules.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-RULE-001',
  name: '"/admin/rules" 주소 진입 시 [서버 규칙] 화면과 [규칙 추가] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버규칙화면(page);

  await test.step('"/admin/rules" 주소 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 규칙] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 규칙', { blocker: true });
    const 확인1 = await verify('[서버 규칙] 화면이 노출된다', (await 화면.틀.제목.textContent())?.trim() === '서버 규칙', true);
    const 확인2 = await verify('[규칙 추가] 버튼이 노출된다', await 화면.규칙추가.isVisible(), true);
    await verify('[서버 규칙] 화면과 [규칙 추가] 버튼이 노출된다', 확인1 && 확인2, true);
  });
});
