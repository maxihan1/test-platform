import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 계정번호 } from './helpers/api.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-019',
  name: 'yuna_locked 프로필 진입 시 팔로우 버튼이 [팔로우 요청]으로 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('신규 가입 계정 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('yuna_locked 계정이 있다', (await 계정번호(page, 'yuna_locked')).length > 0, true, { blocker: true });
  });

  await test.step('yuna_locked 프로필 진입', async () => {
    await 화면.관계까지열기('yuna_locked');
    await verify('팔로우 버튼이 [팔로우 요청]으로 노출된다', await 화면.팔로우요청.isVisible(), true);
  });
});
