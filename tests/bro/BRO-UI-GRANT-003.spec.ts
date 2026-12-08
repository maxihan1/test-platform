import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-GRANT-003',
  name: '아이템 줄이 1줄 노출되고 수량 칸 1 · 골드 칸 0 으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    const 줄 = await verify('아이템 줄이 1줄 노출된다', await 화면.아이템이름칸들.count(), 1);
    const 수량 = await verify('수량 칸이 1 로 표시된다', await 화면.수량칸들.first().inputValue(), '1');
    const 골드 = await verify('골드 칸이 0 으로 표시된다', await 화면.골드칸.inputValue(), '0');
    await verify('아이템 줄이 1줄 노출되고 수량 칸 1 · 골드 칸 0 으로 표시된다', 줄 && 수량 && 골드, true);
  });
});
