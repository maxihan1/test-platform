import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-030',
  name: '내 프로필 [⋯] 메뉴 선택 시 [계정 차단] · [계정 신고] 항목이 노출되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인 후 내 프로필 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.내프로필열기(await 내사용자명(page));
    await verify('[프로필 편집] 버튼이 노출된다', await 화면.프로필편집.isVisible(), true, { blocker: true });
  });

  await test.step('내 프로필 [⋯] 메뉴 선택', async () => {
    await 화면.메뉴있으면열기();
    const 차단 = await verify('[계정 차단] 항목이 노출되지 않는다', await 화면.메뉴항목('계정 차단').isVisible(), false);
    const 신고 = await verify('[계정 신고] 항목이 노출되지 않는다', await 화면.메뉴항목('계정 신고').isVisible(), false);
    await verify('[계정 차단] · [계정 신고] 항목이 노출되지 않는다', 차단 && 신고, true);
  });
});
