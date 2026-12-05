import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIVE-002',
  name: '머리말 배너에 "여기 있는 것들은 계정이 mastodon.maxihan.com에 있는 사람들의 최근 공개 게시물들입니다." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 실시간피드화면(page);

  await test.step('[실시간 피드] 화면 [이 서버] 탭 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('머리말 배너에 "여기 있는 것들은 계정이 mastodon.maxihan.com에 있는 사람들의 최근 공개 게시물들입니다." 문구가 노출된다', await 화면.배너문구('여기 있는 것들은 계정이 mastodon.maxihan.com에 있는 사람들의 최근 공개 게시물들입니다.').isVisible(), true);
  });
});
