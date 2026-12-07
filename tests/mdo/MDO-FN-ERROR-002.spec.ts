import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 비로그인으로 } from './helpers/role-prep.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ERROR-002',
  name: '"/admin/dashboard" 주소 진입 시 403 화면이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
  }),
});

test(spec, async ({ page, expected }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('"/admin/dashboard" 주소 진입', async () => {
    await 비로그인으로(page);
    await 화면.열기();
    await verify('화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    await verify('403 화면이 노출된다', await 화면.오류.문구(expected.권한없음문구).isVisible(), true);
  });
});
