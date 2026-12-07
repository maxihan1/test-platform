import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-022',
  name: "어드민 키로 resolved=false 로 GET /api/v1/admin/reports 호출 시 미해결 신고 배열이 1건 이상 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유"],
  params: null,
  expected: null,
});

test(spec, async ({ admin }) => {
  await test.step("어드민 키로 resolved=false 로 GET /api/v1/admin/reports 호출", async () => {
    const 응답 = await admin.get('/api/v1/admin/reports?resolved=false');
    const 목록 = (await 응답.json()) as Array<Record<string, unknown>>;
    await verify("미해결 신고 배열이 1건 이상 반환된다", 목록.length >= 1, true);
  });
});
