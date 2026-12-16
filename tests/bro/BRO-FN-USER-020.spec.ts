import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 유저화면 } from './pages/users.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-USER-020',
  name: '유저 · 제재 화면 진입 시 [번호] 칸이 큰 것부터 차례로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유저화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('유저 · 제재 화면 진입', async () => {
    await 화면.열기();
    await verify('[유저 · 제재] 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    const 번호들 = (await 화면.유저열글들('번호')).map(Number);
    await verify('[번호] 칸이 큰 것부터 차례로 표시된다', 번호들.join(', '), [...번호들].sort((a, b) => b - a).join(', '));
  });
});
