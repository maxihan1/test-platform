import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 대시보드화면 } from './pages/dashboard.page.js';
import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-LOGIN-017',
  name: '로그아웃 후 보관한 쿠키로 GET /api/ops/summary 요청 시 응답이 200 으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그인 뒤 쿠키 값 보관'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, request, params }) => {
  const 로그인 = new 로그인화면(page);
  const 대시보드 = new 대시보드화면(page);
  let 쿠키값 = '';
  await test.step('로그인 화면에서 운영자 로그인 후 쿠키 값 보관', async () => {
    await 로그인.로그인하고떠날때까지(params.loginId ?? '', params.password ?? '');
    쿠키값 = (await 로그인.운영자쿠키())?.value ?? '';
    await verify('anyrpg_ops 쿠키 값이 보관된다', 쿠키값.length > 0, true, { blocker: true });
  });
  await test.step('로그아웃 후 보관한 쿠키로 GET /api/ops/summary 요청', async () => {
    await 대시보드.그려질때까지();
    await 대시보드.로그아웃창열기();
    await 대시보드.로그아웃확인누르기();
    const 응답 = await request.get('/api/ops/summary', { headers: { cookie: `anyrpg_ops=${쿠키값}` } });
    await verify('응답이 200 으로 표시된다', 응답.status(), 200);
  });
});
