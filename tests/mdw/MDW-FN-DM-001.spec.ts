import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DM-001',
  name: 'hana_photo 프로필 [⋯] 메뉴 [개인 멘션] 선택 시 공개 범위가 [개인 멘션]인 작성 상자가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 프로필 = new 프로필동작화면(page);
  const 화면 = new 작성화면(page);

  await test.step('일반 회원 로그인 후 hana_photo 프로필 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 프로필.열기('hana_photo');
    await verify('hana_photo 프로필 메뉴가 노출된다', await 프로필.메뉴.isVisible(), true, { blocker: true });
  });

  await test.step('hana_photo 프로필 [⋯] 메뉴 [개인 멘션] 선택', async () => {
    await 프로필.메뉴항목선택(/개인 멘션/);
    await 화면.공개범위표시기다리기('개인 멘션');
    await verify('공개 범위가 [개인 멘션]인 작성 상자가 노출된다', (await 화면.공개범위.innerText()).trim(), '개인 멘션');
  });
});
