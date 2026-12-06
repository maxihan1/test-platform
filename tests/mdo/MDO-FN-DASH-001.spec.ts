import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-DASH-001',
  name: '사이드바 [관리] 묶음의 [대시보드] 메뉴 선택 시 "/admin/dashboard" 에 [대시보드] 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    도착주소: z.string().describe('대시보드 화면 주소').default('/admin/dashboard'),
    제목: z.string().describe('대시보드 화면 제목').default('대시보드'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 출발 = new 역할목록화면(page);
  const 화면 = new 대시보드화면(page);

  await test.step('역할 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 출발.열기();
    await verify('역할 화면 제목이 노출된다', (await 출발.틀.제목.innerText()).trim(), '역할', { blocker: true });
  });

  await test.step('사이드바 [관리] 묶음의 [대시보드] 메뉴 선택', async () => {
    await 출발.틀.사이드바.묶음메뉴선택('관리', '대시보드');
    await 화면.틀.제목.waitFor();
    const 주소 = await verify('"/admin/dashboard" 주소로 이동한다', new URL(page.url()).pathname, expected.도착주소);
    const 제목 = await verify('[대시보드] 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), expected.제목);
    await verify('"/admin/dashboard" 에 [대시보드] 화면이 노출된다', 주소 && 제목, true);
  });
});
