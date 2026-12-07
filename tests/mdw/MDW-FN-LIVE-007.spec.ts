import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 시작상태바꾸기, 응답바꾸기 } from './helpers/mock.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-LIVE-007',
  name: '[실시간 피드] 화면 진입 시 "이 피드는 서버 관리자에 의해 비활성화되었습니다." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 실시간피드화면(page);
  let 상태풀기: (() => Promise<void>) | undefined;
  let 목록풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('피드 끔 설정 모킹', async () => {
      await 한국어화면(page);
      상태풀기 = await 시작상태바꾸기(page, { local_live_feed_access: 'disabled' });
      목록풀기 = await 응답바꾸기(page, (주소) => 주소.pathname === '/api/v1/timelines/public', { json: [] });
      await verify('피드 끔 설정 모킹이 걸린다', 상태풀기 !== undefined && 목록풀기 !== undefined, true, { blocker: true });
    });

    await test.step('[실시간 피드] 화면 진입', async () => {
      await 화면.열기();
      await verify('"이 피드는 서버 관리자에 의해 비활성화되었습니다." 문구가 노출된다', await 화면.비활성안내.isVisible(), true);
    });
  } finally {
    if (목록풀기) await 목록풀기();
    if (상태풀기) await 상태풀기();
  }
});
