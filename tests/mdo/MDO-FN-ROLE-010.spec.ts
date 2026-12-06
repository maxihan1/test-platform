import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할수정화면 } from './pages/role-edit.page.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ROLE-010',
  name: 'Admin 역할 수정 화면 진입 시 [우선순위] 칸과 권한 체크박스 영역이 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Admin 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('Admin 아이디').optional().meta({ secret: true, account: 'Admin' }),
    adminPassword: z.string().describe('Admin 비밀번호').optional().meta({ secret: true, account: 'Admin' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 역할목록화면(page);
  const 화면 = new 역할수정화면(page);

  await test.step('Admin 역할 수정 화면 진입', async () => {
    await 로그인하기(page, params.adminId, params.adminPassword);
    await 목록.열기();
    await 목록.수정열기('Admin');
    await verify('Admin 역할 수정 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), 'Admin 역할 수정', { blocker: true });
    const 우선순위 = await verify('[우선순위] 칸이 노출되지 않는다', await 화면.우선순위칸.isVisible(), false);
    const 권한 = await verify('권한 체크박스 영역이 노출되지 않는다', await 화면.권한영역.isVisible(), false);
    await verify('[우선순위] 칸과 권한 체크박스 영역이 노출되지 않는다', 우선순위 && 권한, true);
  });
});
