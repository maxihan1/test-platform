import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIVE-003',
  name: '머리말 배너에 "이 게시물들은 mastodon.maxihan.com에 있는 사람들이 팔로우하는 페디버스 사용자들의 최신 공개 게시물입니다." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 실시간피드화면(page);

  await test.step('[실시간 피드] 화면 진입', async () => {
    await 한국어화면(page);
    await 화면.열기();
    await verify('[모두] 탭이 노출된다', await 화면.탭('모두').isVisible(), true, { blocker: true });
  });

  await test.step('[실시간 피드] 화면 [모두] 탭 진입', async () => {
    await 화면.탭선택하고기다리기('모두');
    const 떴다 = await 화면.배너문구('이 게시물들은 mastodon.maxihan.com에 있는 사람들이 팔로우하는 페디버스 사용자들의 최신 공개 게시물입니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('머리말 배너에 "이 게시물들은 mastodon.maxihan.com에 있는 사람들이 팔로우하는 페디버스 사용자들의 최신 공개 게시물입니다." 문구가 노출된다', 떴다, true);
  });
});
