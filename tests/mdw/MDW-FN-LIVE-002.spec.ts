import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 응답바꾸기 } from './helpers/mock.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIVE-002',
  name: '[실시간 피드] 화면 [이 서버] 탭 진입 시 "로컬 타임라인에 아무것도 없습니다. 아무거나 적어 보세요!" 문구가 노출된다',
  precondition: ['비로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 실시간피드화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('실시간 피드 0건 응답 모킹', async () => {
      await 한국어화면(page);
      풀기 = await 응답바꾸기(page, (주소) => 주소.pathname === '/api/v1/timelines/public', { json: [] });
      await verify('실시간 피드 응답 모킹이 걸린다', 풀기 !== undefined, true, { blocker: true });
    });

    await test.step('[실시간 피드] 화면 [이 서버] 탭 진입', async () => {
      await 화면.열기();
      await verify('"로컬 타임라인에 아무것도 없습니다. 아무거나 적어 보세요!" 문구가 노출된다', await 화면.빈안내.isVisible(), true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
