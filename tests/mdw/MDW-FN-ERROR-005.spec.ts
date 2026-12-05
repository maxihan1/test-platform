import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 오류화면 } from './pages/error.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-005',
  name: '아무 화면 진입 시 403 화면이 노출된다',
  precondition: ['운영툴 IP 규칙 접근 차단'],
  held: '보류 — 테스트 실행 IP 를 막으면 같은 서버의 다른 케이스가 막힌다',
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 오류화면(page);

  await test.step('아무 화면 진입', async () => {
    await 한국어화면(page);
    await verify('403 화면이 노출된다', await 화면.열기('/about'), 403);
  });
});
