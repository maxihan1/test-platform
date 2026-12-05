import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 시작상태바꾸기 } from './helpers/mock.helper.js';
import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-TAG-003',
  name: '비공개 해시태그 피드 화면 진입 시 "이 해시태그를 확인하고 팔로우하려면 가입 또는 로그인하세요." 문구가 노출된다',
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 해시태그화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('해시태그 피드 비공개 설정 모킹', async () => {
      await 한국어화면(page);
      풀기 = await 시작상태바꾸기(page, { local_topic_feed_access: 'authenticated', remote_topic_feed_access: 'authenticated' });
      await verify('해시태그 피드 비공개 설정 모킹이 걸린다', 풀기 !== undefined, true, { blocker: true });
    });

    await test.step('비공개 해시태그 피드 화면 진입', async () => {
      await 화면.열기('카페');
      const 떴다 = await 화면.비공개안내.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('"이 해시태그를 확인하고 팔로우하려면 가입 또는 로그인하세요." 문구가 노출된다', 떴다, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
