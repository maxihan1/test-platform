import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-009',
  name: "GET /api/v2/instance 호출 시 registrations 가 enabled true · approval_required false · reason_required false 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/v2/instance 호출", async () => {
    const 응답 = await request.get('/api/v2/instance');
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    const 가입 = 몸.registrations as Record<string, unknown> | undefined;
    const 값1 = await verify("registrations.enabled 가 true 로 반환된다", 가입?.enabled, true);
    const 값2 = await verify("registrations.approval_required 가 false 로 반환된다", 가입?.approval_required, false);
    const 값3 = await verify("registrations.reason_required 가 false 로 반환된다", 가입?.reason_required, false);
    await verify("registrations 가 enabled true · approval_required false · reason_required false 로 반환된다", 값1 && 값2 && 값3, true);
  });
});
