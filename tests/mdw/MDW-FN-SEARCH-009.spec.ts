import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 한국어화면 } from './helpers/page-setup.helper.js';
import { 실시간피드화면 } from './pages/live.page.js';
import { 검색화면 } from './pages/search.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-SEARCH-009',
  name: '검색 결과 [게시물] 탭 선택 시 "결과가 없습니다." 문구가 노출되고 "로그인되어 있을 때만 할 수 있습니다."는 노출되지 않는다',
  precondition: ['비로그인 상태'],
  params: z.object({
    검색어: z.string().min(1).describe('검색어 — 영문 소문자로 된 낱말').default('hana'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 피드 = new 실시간피드화면(page);
  const 검색 = new 검색화면(page);

  await test.step('검색 결과 화면 진입', async () => {
    await 한국어화면(page);
    await 피드.열기();
    await 검색.비로그인검색하기(params.검색어);
    await verify('[게시물] 탭이 노출된다', await 검색.탭('게시물').isVisible(), true, { blocker: true });
  });

  await test.step('검색 결과 [게시물] 탭 선택', async () => {
    await 검색.탭선택('게시물');
    const 떴다 = await 검색.결과없음.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 결과없음 = await verify('[게시물] 탭에 "결과가 없습니다." 문구가 노출된다', 떴다, true);
    const 로그인안내없음 = await verify('"로그인되어 있을 때만 할 수 있습니다."는 노출되지 않는다', await 검색.로그인만안내.isVisible(), false);
    await verify('"결과가 없습니다." 문구가 노출되고 "로그인되어 있을 때만 할 수 있습니다."는 노출되지 않는다', 결과없음 && 로그인안내없음, true);
  });
});
