import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공개설문번호, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-POLL-007',
  name: "choices 없이 POST /api/v1/polls/{id}/votes 호출 시 응답 코드가 400 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 설문 = '';
  await test.step('minjun_dev 투표 글의 설문 번호 조회', async () => {
    설문 = await 공개설문번호(request, 'minjun_dev');
    await verify('준비한 대상 번호가 조회된다', 설문 !== '', true, { blocker: true });
  });
  await test.step('choices 없이 POST /api/v1/polls/{id}/votes 호출', async () => {
    const 응답 = await request.post(`/api/v1/polls/${설문}/votes`, { headers: 인증머리(params.user1Password), data: {} });
    await verify('응답 코드가 400 으로 반환된다', 응답.status(), 400);
  });
});
