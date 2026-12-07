import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할추가화면 } from './pages/role-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-049',
  name: '역할 추가 화면 진입 시 [관리자] · [데브옵스] · [이메일 구독 관리] · [심사 없이 사용자 초대] 체크박스가 비활성화된다',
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
    const 막힘1 = await verify('[관리자] 체크박스가 비활성화된다', await 화면.권한('관리자').isDisabled(), true);
    const 막힘2 = await verify('[데브옵스] 체크박스가 비활성화된다', await 화면.권한('데브옵스').isDisabled(), true);
    const 막힘3 = await verify('[이메일 구독 관리] 체크박스가 비활성화된다', await 화면.권한('이메일 구독 관리').isDisabled(), true);
    const 막힘4 = await verify('[심사 없이 사용자 초대] 체크박스가 비활성화된다', await 화면.권한('심사 없이 사용자 초대').isDisabled(), true);
    await verify('[관리자] · [데브옵스] · [이메일 구독 관리] · [심사 없이 사용자 초대] 체크박스가 비활성화된다', 막힘1 && 막힘2 && 막힘3 && 막힘4, true);
  });
});
