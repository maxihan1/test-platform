import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-NAV-014',
  name: '"/admin/dashboard" 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 대시보드 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    도착주소: z.string().describe('도착 화면 주소').default('/admin/dashboard'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);
  const 계정목록 = new 계정목록화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
  });

  await test.step('사이드바 [관리] 묶음의 [대시보드] 메뉴 선택', async () => {
    await 계정목록.열기();
    await verify('출발 화면이 계정 목록이다', new URL(page.url()).pathname, 계정목록화면.주소, { blocker: true });
    await 화면.틀.사이드바.묶음메뉴선택('관리', '대시보드');
    await verify('"/admin/dashboard" 화면으로 이동한다', new URL(page.url()).pathname, expected.도착주소);
  });
});
