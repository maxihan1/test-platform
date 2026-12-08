import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-COMMON-004',
  name: '브라우저 탭 제목이 "운영자 로그인 | Boss Room"으로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그인하지 않은 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 로그인화면(page);
  await test.step('로그인 화면 진입', async () => {
    await 화면.로그아웃상태로열기();
    await verify('[아이디] 입력칸이 노출된다', await 화면.아이디칸.isVisible(), true, { blocker: true });
    await verify('브라우저 탭 제목이 "운영자 로그인 | Boss Room"으로 표시된다', await 화면.탭제목(), '운영자 로그인 | Boss Room');
  });
});
