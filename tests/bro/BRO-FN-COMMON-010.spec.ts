import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-COMMON-010',
  name: '지급 · 회수 화면 진입 시 지급 이력 표가 20건 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({
    줄수: z.number().describe('지급 이력 표 줄 수').default(20),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    const 전체 = ((await (await page.request.get('/api/ops/grants?page=1&size=1')).json()) as { total: number }).total;
    await verify('지급 이력이 21건 이상 있다', 전체 > 20, true, { blocker: true });
    await verify('지급 이력 표가 20건 표시된다', await 화면.이력줄들.count(), expected.줄수);
  });
});
