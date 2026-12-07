import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-074',
  name: "나를 차단한 blocker_baek 의 GET /api/v1/accounts/{id}/statuses 호출 시 글 목록이 200 과 빈 배열로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.user1Password);
  let 계정 = '';
  await test.step('blocker_baek 계정 번호 조회', async () => {
    계정 = await 계정번호(request, 'blocker_baek');
    await verify('blocker_baek 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("나를 차단한 blocker_baek 의 GET /api/v1/accounts/{id}/statuses 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/statuses`, { headers: 머리 });
    const 코드 = await verify('글 목록 조회 응답 코드가 200 으로 반환된다', 응답.status(), 200);
    const 비었음 = await verify('글 목록이 빈 배열로 반환된다', JSON.stringify(await 응답.json()), '[]');
    await verify("글 목록이 200 과 빈 배열로 반환된다", 코드 && 비었음, true);
  });
  await test.step("나를 차단한 blocker_baek 의 GET /api/v1/accounts/{id}/followers 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/followers`, { headers: 머리 });
    const 코드 = await verify('팔로워 목록 조회 응답 코드가 200 으로 반환된다', 응답.status(), 200);
    const 비었음 = await verify('팔로워 목록이 빈 배열로 반환된다', JSON.stringify(await 응답.json()), '[]');
    await verify("팔로워 목록이 200 과 빈 배열로 반환된다", 코드 && 비었음, true);
  });
  await test.step("나를 차단한 blocker_baek 의 GET /api/v1/accounts/{id}/following 호출", async () => {
    const 응답 = await request.get(`/api/v1/accounts/${계정}/following`, { headers: 머리 });
    const 코드 = await verify('팔로잉 목록 조회 응답 코드가 200 으로 반환된다', 응답.status(), 200);
    const 비었음 = await verify('팔로잉 목록이 빈 배열로 반환된다', JSON.stringify(await 응답.json()), '[]');
    await verify("팔로잉 목록이 200 과 빈 배열로 반환된다", 코드 && 비었음, true);
  });
});
