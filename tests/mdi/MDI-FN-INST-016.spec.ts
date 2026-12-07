import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'MDI-FN-INST-016',
  name: "date=2026-01-01 로 GET /api/v1/instance/terms_of_service/{date} 호출 시 응답 코드가 404 이고 error 가 \"Record not found\" 로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
});

test(spec, async ({ request }) => {
  await test.step("date=2026-01-01 로 GET /api/v1/instance/terms_of_service/{date} 호출", async () => {
    const 응답 = await request.get('/api/v1/instance/terms_of_service/2026-01-01');
    const 코드 = await verify('날짜 지정 약관 응답 코드가 404 로 반환된다', 응답.status(), 404);
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    const 문구 = await verify('날짜 지정 약관 응답의 error 가 "Record not found" 로 반환된다', 몸.error, 'Record not found');
    await verify("응답 코드가 404 이고 error 가 \"Record not found\" 로 반환된다", 코드 && 문구, true);
  });
});
