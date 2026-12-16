import { defineCase, test, verify } from '@platform/kit';

import { 계정번호, 공개글번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-035',
  name: "잘못된 토큰으로 GET /api/v1/accounts/{id}/statuses 호출 시 GET /api/v1/accounts/{id}/statuses 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["잘못된 토큰 보유", "hana_photo 계정 있음", "공개 글 1건 이상"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  let 계정 = '';
  let 글번호 = '';
  await test.step("hana_photo 계정 · 공개 글 번호 조회", async () => {
    계정 = await 계정번호(request, 'hana_photo');
    글번호 = await 공개글번호(request);
    await verify('준비한 대상 번호가 조회된다', [계정, 글번호].includes(''), false, { blocker: true });
  });
  await test.step("잘못된 토큰으로 GET /api/v1/accounts/{id}/statuses 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/statuses`, { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/accounts/{id}/statuses 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("잘못된 토큰으로 POST /api/v1/accounts/{id}/unendorse 호출", async () => {
    const 응답 = await request.post(`/api/v1/accounts/${계정}/unendorse`, { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("POST /api/v1/accounts/{id}/unendorse 응답 코드가 401 로 반환된다", 응답.status(), 401);
  });
  await test.step("잘못된 토큰으로 GET /api/v1/timelines/tag/{hashtag} 호출", async () => {
    const 응답 = await request.get("/api/v1/timelines/tag/qa", { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/timelines/tag/{hashtag} 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("잘못된 토큰으로 GET /api/v1/statuses/{id}/reblogged_by 호출", async () => {
    const 응답 = await request.get(`/api/v1/statuses/${글번호}/reblogged_by`, { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/statuses/{id}/reblogged_by 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("잘못된 토큰으로 GET /api/v1/statuses/{id}/favourited_by 호출", async () => {
    const 응답 = await request.get(`/api/v1/statuses/${글번호}/favourited_by`, { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/statuses/{id}/favourited_by 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("잘못된 토큰으로 GET /api/v1/accounts/{account_id}/collections 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/collections`, { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/accounts/{account_id}/collections 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
