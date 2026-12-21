import { defineCase, test, verify } from '@platform/kit';

import { 계정번호, 공개글번호, 공개설문번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-OAUTH-034',
  name: "잘못된 토큰으로 GET /api/v1/statuses 호출 시 GET /api/v1/statuses 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["잘못된 토큰 보유", "공개 설문 글 1건 이상", "공개 글 1건 이상", "hana_photo 계정 있음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  let 설문번호 = '';
  let 글번호 = '';
  let 계정 = '';
  await test.step("공개 설문 · 공개 글 · hana_photo 계정 번호 조회", async () => {
    설문번호 = await 공개설문번호(request);
    글번호 = await 공개글번호(request);
    계정 = await 계정번호(request, 'hana_photo');
    await verify('준비한 대상 번호가 조회된다', [설문번호, 글번호, 계정].includes(''), false, { blocker: true });
  });
  await test.step("잘못된 토큰으로 GET /api/v1/statuses 호출", async () => {
    const 응답 = await request.get("/api/v1/statuses", { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/statuses 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("잘못된 토큰으로 GET /api/v1/polls/{id} 호출", async () => {
    const 응답 = await request.get(`/api/v1/polls/${설문번호}`, { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/polls/{id} 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("잘못된 토큰으로 GET /api/v1/statuses/{id} 호출", async () => {
    const 응답 = await request.get(`/api/v1/statuses/${글번호}`, { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/statuses/{id} 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("유행 링크가 없을 때 잘못된 토큰으로 GET /api/v1/timelines/link 호출", async () => {
    const 응답 = await request.get("/api/v1/timelines/link", { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/timelines/link 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("잘못된 토큰으로 acct=hana_photo 를 붙여 GET /api/v1/accounts/lookup 호출", async () => {
    const 응답 = await request.get("/api/v1/accounts/lookup?acct=hana_photo", { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/accounts/lookup 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("잘못된 토큰과 없는 번호로 GET /api/v1/collections/{id} 호출", async () => {
    const 응답 = await request.get("/api/v1/collections/999999999999999999", { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/collections/{id} 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("잘못된 토큰으로 GET /api/v1/timelines/public 호출", async () => {
    const 응답 = await request.get("/api/v1/timelines/public", { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/timelines/public 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("잘못된 토큰으로 POST /api/v1/accounts/{id}/endorse 호출", async () => {
    const 응답 = await request.post(`/api/v1/accounts/${계정}/endorse`, { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("POST /api/v1/accounts/{id}/endorse 응답 코드가 401 로 반환된다", 응답.status(), 401);
  });
  await test.step("잘못된 토큰으로 GET /api/v1/statuses/{id}/context 호출", async () => {
    const 응답 = await request.get(`/api/v1/statuses/${글번호}/context`, { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/statuses/{id}/context 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
  await test.step("잘못된 토큰으로 GET /api/v1/statuses/{id}/history 호출", async () => {
    const 응답 = await request.get(`/api/v1/statuses/${글번호}/history`, { headers: { Authorization: 'Bearer qa-invalid-token' } });
    await verify("GET /api/v1/statuses/{id}/history 응답 코드가 200 으로 반환된다", 응답.status(), 200);
  });
});
