import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-NAV-002',
  name: '대시보드 화면 진입 시 사이드바에 [업데이트 사용 가능] · [긴급 업데이트 대기중] 메뉴가 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Admin 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    adminId: z.string().describe('Admin 아이디').optional().meta({ secret: true, account: 'Admin' }),
    adminPassword: z.string().describe('Admin 비밀번호').optional().meta({ secret: true, account: 'Admin' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('Owner 계정으로 대기 중인 업데이트 확인 후 Admin 계정 로그인', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    const 대기중 = (await 화면.사이드바메뉴보임('긴급 업데이트 대기중')) || (await 화면.사이드바메뉴보임('업데이트 사용 가능'));
    await verify('Owner 사이드바에 [긴급 업데이트 대기중] 또는 [업데이트 사용 가능] 메뉴가 노출된다', 대기중, true, { blocker: true });
    await 로그인하기(page, params.adminId, params.adminPassword);
  });

  await test.step('대시보드 화면 진입', async () => {
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    const 숨김1 = await verify('[업데이트 사용 가능] 메뉴가 노출되지 않는다', await 화면.사이드바메뉴보임('업데이트 사용 가능'), false);
    const 숨김2 = await verify('[긴급 업데이트 대기중] 메뉴가 노출되지 않는다', await 화면.사이드바메뉴보임('긴급 업데이트 대기중'), false);
    await verify('사이드바에 [업데이트 사용 가능] · [긴급 업데이트 대기중] 메뉴가 노출되지 않는다', 숨김1 && 숨김2, true);
  });
});
