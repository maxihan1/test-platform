import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 관계바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나, 사라졌나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-028',
  name: 'qa_user2 프로필 [차단 해제] 선택 시 "차단함" 배지가 노출되지 않는다',
  precondition: ['두 번째 사용자를 차단한 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('신규 가입 계정 로그인 후 qa_user2 차단', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 관계바꾸기(page, 'qa_user2', 'block');
  });

  await test.step('qa_user2 차단 확인', async () => {
    await 화면.관계까지열기('qa_user2');
    await verify('"차단함" 배지가 노출된다', await 나타났나(화면.배지('차단함')), true, { blocker: true });
  });

  await test.step('qa_user2 프로필 [차단 해제] 선택', async () => {
    await 화면.확인하고관계바꾸기(화면.차단해제, '차단 해제');
    await verify('"차단함" 배지가 노출되지 않는다', await 사라졌나(화면.배지('차단함')), true);
  });
});
