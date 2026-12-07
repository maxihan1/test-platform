import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-017',
  name: "토큰 없이 DELETE /api/v1/collections/{collection_id}/items/{id} 호출 시 응답 코드가 401 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  await test.step("토큰 없이 DELETE /api/v1/collections/{collection_id}/items/{id} 호출", async () => {
    const 응답 = await request.delete("/api/v1/collections/999999999999999999/items/999999999999999999");
    await verify("응답 코드가 401 로 반환된다", 응답.status(), 401);
  });
});
