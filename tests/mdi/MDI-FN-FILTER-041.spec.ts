import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 필터만들기, 필터지우기, 인증머리 } from './helpers/api.helper.js';
import { 길이맞춘이름 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-041',
  name: "keyword 512자로 필터 키워드 추가 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    키워드길이: z.number().int().min(1).describe('필터 keyword 글자 수 — 1~512').default(512),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  try {
    await test.step("내 필터 생성", async () => {
      번호 = (await 필터만들기(request, params.user1Password, { title: 고유이름('filter'), context: ['home'], filter_action: 'warn' })).id;
      await verify('내 필터가 생성된다', 번호 === '', false, { blocker: true });
    });
    await test.step("keyword 512자로 필터 키워드 추가", async () => {
      const 응답 = await request.post(`/api/v2/filters/${번호}/keywords`, { headers: 인증머리(params.user1Password), data: { keyword: 길이맞춘이름('kw', params.키워드길이) } });
      await verify("응답 코드가 200 으로 반환된다", 응답.status(), 200);
    });
  } finally {
    await 필터지우기(request, params.user1Password, 번호);
  }
});
