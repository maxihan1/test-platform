import { defineCase, test, verify } from '@platform/kit';

import { 관리계정찾기 } from './helpers/signup.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-079',
  name: "삭제 요청된 계정의 GET /api/v1/accounts/{id}/statuses 호출 시 글 목록 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["어드민 키 보유", "삭제 요청된 계정 qa_api_gone 존재"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ admin, request }) => {
  let 계정 = '';
  await test.step('qa_api_gone 계정 번호 조회', async () => {
    계정 = String((await 관리계정찾기(admin, 'qa_api_gone'))?.id ?? '');
    await verify('qa_api_gone 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("삭제 요청된 계정의 GET /api/v1/accounts/{id}/statuses 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/statuses`);
    await verify("글 목록 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("삭제 요청된 계정의 GET /api/v1/accounts/{id}/followers 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/followers`);
    await verify("팔로워 목록 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
  await test.step("삭제 요청된 계정의 GET /api/v1/accounts/{id}/following 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/following`);
    await verify("팔로잉 목록 응답 코드가 404 로 반환된다", 응답.status(), 404);
  });
});
