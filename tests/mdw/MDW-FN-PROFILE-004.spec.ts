import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-004',
  name: '내 프로필 화면 진입 시 개인 메모 메뉴와 구획이 노출되지 않는다',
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
  let 사용자명 = '';

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    사용자명 = await 내사용자명(page);
    await verify('내 사용자명을 읽는다', 사용자명 !== '', true, { blocker: true });
  });

  await test.step('내 프로필 화면 진입', async () => {
    await 화면.내프로필열기(사용자명);
    await 화면.메뉴있으면열기();
    const 메뉴 = await verify('개인 메모 메뉴가 노출되지 않는다', await 화면.메뉴항목(/개인 메모/).isVisible(), false);
    const 구획 = await verify('개인 메모 구획이 노출되지 않는다', await 화면.메모제목.isVisible(), false);
    await verify('개인 메모 메뉴와 구획이 노출되지 않는다', 메뉴 && 구획, true);
  });
});
