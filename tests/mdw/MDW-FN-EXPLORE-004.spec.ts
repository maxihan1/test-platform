import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 유행중화면 } from './pages/explore.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EXPLORE-004',
  name: '[유행 중] 화면 진입 시 오류 알림 없이 빈 화면 문구가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 유행중화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('유행 목록 500 응답 모킹', async () => {
      await 한국어화면(page);
      풀기 = await 응답바꾸기(page, (주소) => 주소.pathname === '/api/v1/trends/statuses', { 상태: 500, json: { error: 'Internal Server Error' } });
      await verify('유행 목록 응답 모킹이 걸린다', 풀기 !== undefined, true, { blocker: true });
    });

    await test.step('[유행 중] 화면 진입', async () => {
      await 화면.비어도열기();
      const 빈화면 = await verify('빈 화면 문구가 노출된다', await 화면.빈안내.isVisible(), true);
      const 알림없음 = await verify('오류 알림이 노출되지 않는다', await 화면.알림띠.isVisible(), false);
      await verify('오류 알림 없이 빈 화면 문구가 노출된다', 빈화면 && 알림없음, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
