import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-073',
  name: "GET /api/proofs 호출 시 응답 코드가 404 이고 본문이 JSON 이 아닌 HTML 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("GET /api/proofs 호출", async () => {
    const 응답 = await request.get('/api/proofs');
    const 코드 = await verify('/api/proofs 응답 코드가 404 로 반환된다', 응답.status(), 404);
    const 화면 = await verify('응답 본문이 HTML 로 반환된다', (await 응답.text()).toLowerCase().includes('<html'), true);
    await verify("응답 코드가 404 이고 본문이 JSON 이 아닌 HTML 로 반환된다", 코드 && 화면, true);
  });
});
