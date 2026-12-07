import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-090',
  name: "어드민 키로 GET /api/v1/admin/trends/tags 호출 시 인기 태그 후보 배열이 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "가을 태그 유행 검토 대기 상태"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  await test.step("어드민 키로 GET /api/v1/admin/trends/tags 호출", async () => {
    const 응답 = await admin.get('/api/v1/admin/trends/tags');
    await verify("인기 태그 후보 배열이 반환된다", Array.isArray(await 응답.json()), true);
  });
});
