import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-DASH-008',
  name: '[새 사용자] 타일 선택 시 로컬 계정 목록 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 대시보드 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    도착주소: z.string().describe('도착 화면 주소').default('/admin/accounts?origin=local'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    await 화면.다그려질때까지();
  });

  await test.step('[새 사용자] 타일 선택', async () => {
    await 화면.타일선택('새 사용자');
    const 주소 = new URL(page.url());
    await verify('로컬 계정 목록 화면으로 이동한다', `${주소.pathname}${주소.search}`, expected.도착주소);
  });
});
