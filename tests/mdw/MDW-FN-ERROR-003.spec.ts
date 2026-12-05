import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-003',
  name: 'yuna_locked 프로필 [팔로우 요청] 선택 후 새로고침 시 팔로워 수가 요청 전 숫자로 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 프로필 = new 프로필동작화면(page);
  let 앞 = '';

  await test.step('신규 가입 계정으로 로그인 후 yuna_locked 프로필 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 프로필.열기('yuna_locked');
    const 버튼 = await 프로필.팔로우요청.or(프로필.팔로우).first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
    앞 = await 프로필.팔로워수.innerText();
    await verify('팔로우 요청 버튼이 노출된다', 버튼, true, { blocker: true });
  });

  await test.step('yuna_locked 프로필 [팔로우 요청] 선택 후 새로고침', async () => {
    await 프로필.팔로우요청.or(프로필.팔로우).first().click();
    await 프로필.요청취소.waitFor();
    await 프로필.열기('yuna_locked');
    await verify('팔로워 수가 요청 전 숫자로 표시된다', await 프로필.팔로워수.innerText(), 앞);
  });
});
