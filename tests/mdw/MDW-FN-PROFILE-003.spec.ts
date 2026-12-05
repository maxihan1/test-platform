import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-003',
  name: 'hana_photo 프로필 [⋯] 메뉴 선택 시 [개인 메모 추가] 항목이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인 후 hana_photo 프로필 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.관계까지열기('hana_photo');
    await verify('[⋯] 메뉴 버튼이 노출된다', await 화면.메뉴.isVisible(), true, { blocker: true });
  });

  await test.step('hana_photo 프로필 [⋯] 메뉴 선택', async () => {
    await 화면.메뉴열기();
    await verify('[개인 메모 추가] 항목이 노출된다', await 화면.메뉴항목(/개인 메모 추가/).isVisible(), true);
  });
});
