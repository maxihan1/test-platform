import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-TL-005',
  name: "GET /api/v1/timelines/tag/오늘의사진 호출 시 모든 글의 tags 에 오늘의사진이 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step('GET /api/v1/timelines/tag/오늘의사진 호출', async () => {
    const 응답 = await request.get(`/api/v1/timelines/tag/${encodeURIComponent('오늘의사진')}?limit=40`);
    const 몸 = (await 응답.json().catch(() => null)) as unknown;
    const 글들 = (Array.isArray(몸) ? 몸 : []) as Record<string, unknown>[];
    await verify('오늘의사진 해시태그 글이 1건 이상 반환된다', 글들.length >= 1, true);
    await verify('모든 글의 tags 에 오늘의사진이 반환된다', 글들.every((g) => Array.isArray(g.tags) && g.tags.some((t) => String((t as Record<string, unknown>).name).toLowerCase() === '오늘의사진')), true);
  });
});
