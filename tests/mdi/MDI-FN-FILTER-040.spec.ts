import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 필터만들기, 필터지우기, 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 길이맞춘이름, 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-040',
  name: "title 257자로 필터 만들기 시 필터가 만들어지지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    제목길이: z.number().int().min(1).describe('필터 title 글자 수 — 257 이상').default(257),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  const 이름 = 길이맞춘이름('filter', params.제목길이);
  let 번호 = '';
  try {
    await test.step("title 257자로 필터 만들기", async () => {
      번호 = (await 필터만들기(request, params.user1Password, { title: 이름, context: ['home'], filter_action: 'warn' })).id;
      const 목록 = await 응답읽기(await request.get('/api/v2/filters', { headers: 인증머리(params.user1Password) }));
      await verify("필터가 만들어지지 않는다", 줄목록(목록.body).map((f) => f.title).includes(이름), false);
    });
  } finally {
    await 필터지우기(request, params.user1Password, 번호);
  }
});
