import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-022',
  name: 'yuna_locked 프로필 [팔로우 요청] 선택 시 버튼이 [요청 취소]로 변경된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('신규 가입 계정 로그인 후 yuna_locked 프로필 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 화면.관계까지열기('yuna_locked');
    await verify('[팔로우 요청] 버튼이 노출된다', await 화면.팔로우요청.isVisible(), true, { blocker: true });
  });

  await test.step('yuna_locked 프로필 [팔로우 요청] 선택', async () => {
    await 화면.관계버튼누르기(화면.팔로우요청);
    await verify('버튼이 [요청 취소]로 변경된다', await 나타났나(화면.요청취소), true);
  });
});
