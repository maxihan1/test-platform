import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'BRO-FN-SANCTION-032',
  name: 'GET /api/ops/users?page=0 요청 시 응답 목록이 page=1 응답과 같게 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  let 첫쪽 = '';
  await test.step('GET /api/ops/users?page=1 요청', async () => {
    const 응답 = await page.request.get('/api/ops/users?q=&page=1&size=20');
    await verify('page=1 응답 상태가 200 으로 표시된다', 응답.status(), 200, { blocker: true });
    첫쪽 = ((await 응답.json()) as { items: { id: number }[] }).items.map((u) => u.id).join(', ');
  });
  await test.step('GET /api/ops/users?page=0 요청', async () => {
    const 응답 = await page.request.get('/api/ops/users?q=&page=0&size=20');
    const 목록 = ((await 응답.json()) as { items?: { id: number }[] }).items ?? [];
    await verify('응답 목록이 page=1 응답과 같게 표시된다', 목록.map((u) => u.id).join(', '), 첫쪽);
  });
});
