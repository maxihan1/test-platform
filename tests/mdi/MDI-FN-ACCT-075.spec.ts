import { defineCase, test, verify } from '@platform/kit';

import { 계정번호 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-075',
  name: "정지된 scam_park 의 GET /api/v1/accounts/{id}/statuses 호출 시 글 목록이 200 과 빈 배열로 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: null,
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request }) => {
  let 계정 = '';
  await test.step('scam_park 계정 번호 조회', async () => {
    계정 = await 계정번호(request, 'scam_park');
    await verify('scam_park 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("정지된 scam_park 의 GET /api/v1/accounts/{id}/statuses 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/statuses`);
    const 코드 = await verify('글 목록 조회 응답 코드가 200 으로 반환된다', 응답.status(), 200);
    const 비었음 = await verify('글 목록이 빈 배열로 반환된다', JSON.stringify(await 응답.json()), '[]');
    await verify("글 목록이 200 과 빈 배열로 반환된다", 코드 && 비었음, true);
  });
  await test.step("정지된 scam_park 의 GET /api/v1/accounts/{id}/followers 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/followers`);
    const 코드 = await verify('팔로워 목록 조회 응답 코드가 200 으로 반환된다', 응답.status(), 200);
    const 비었음 = await verify('팔로워 목록이 빈 배열로 반환된다', JSON.stringify(await 응답.json()), '[]');
    await verify("팔로워 목록이 200 과 빈 배열로 반환된다", 코드 && 비었음, true);
  });
  await test.step("정지된 scam_park 의 GET /api/v1/accounts/{id}/following 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/following`);
    const 코드 = await verify('팔로잉 목록 조회 응답 코드가 200 으로 반환된다', 응답.status(), 200);
    const 비었음 = await verify('팔로잉 목록이 빈 배열로 반환된다', JSON.stringify(await 응답.json()), '[]');
    await verify("팔로잉 목록이 200 과 빈 배열로 반환된다", 코드 && 비었음, true);
  });
});
