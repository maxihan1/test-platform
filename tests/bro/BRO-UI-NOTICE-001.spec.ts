import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 공지화면 } from './pages/notices.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-NOTICE-001',
  name: '안내 "켜져 있고 기간 안인 공지만 게임 로그인 화면 · 접속 중 알림에 나갑니다."와 [새 공지] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('공지 화면 진입', async () => {
    await 화면.열기();
    const 안내 = await verify('안내 "켜져 있고 기간 안인 공지만 게임 로그인 화면 · 접속 중 알림에 나갑니다."가 노출된다', await 화면.안내.isVisible(), true);
    const 버튼 = await verify('[새 공지] 버튼이 노출된다', await 화면.새공지버튼.isVisible(), true);
    await verify('안내 "켜져 있고 기간 안인 공지만 게임 로그인 화면 · 접속 중 알림에 나갑니다."와 [새 공지] 버튼이 노출된다', 안내 && 버튼, true);
  });
});
