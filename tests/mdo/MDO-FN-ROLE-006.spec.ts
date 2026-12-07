import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할추가화면 } from './pages/role-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-006',
  name: '역할 추가 화면 진입 시 Admin 이 가지지 않은 [데브옵스] 권한 체크박스가 비활성화된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Admin 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('Admin 아이디').optional().meta({ secret: true, account: 'Admin' }),
    adminPassword: z.string().describe('Admin 비밀번호').optional().meta({ secret: true, account: 'Admin' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 역할추가화면(page);

  await test.step('역할 추가 화면 진입', async () => {
    await 로그인하기(page, params.adminId, params.adminPassword);
    await 화면.열기();
    await verify('역할 추가 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '역할 추가', { blocker: true });
    await verify('Admin 이 가지지 않은 [데브옵스] 권한 체크박스가 비활성화된다', await 화면.권한('데브옵스').isDisabled(), true);
  });
});
