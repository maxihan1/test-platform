import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 필터만들기, 필터지우기, 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 길이맞춘이름, 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-042',
  name: "keyword 513자로 필터 키워드 추가 시 키워드가 추가되지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    키워드길이: z.number().int().min(1).describe('필터 keyword 글자 수 — 513 이상').default(513),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.user1Password);
  let 번호 = '';
  try {
    await test.step("내 필터 생성", async () => {
      번호 = (await 필터만들기(request, params.user1Password, { title: 고유이름('filter'), context: ['home'], filter_action: 'warn' })).id;
      await verify('내 필터가 생성된다', 번호 === '', false, { blocker: true });
    });
    await test.step("keyword 513자로 필터 키워드 추가", async () => {
      const 키워드 = 길이맞춘이름('kw', params.키워드길이);
      await request.post(`/api/v2/filters/${번호}/keywords`, { headers: 머리, data: { keyword: 키워드 } });
      const 목록 = await 응답읽기(await request.get(`/api/v2/filters/${번호}/keywords`, { headers: 머리 }));
      await verify("키워드가 추가되지 않는다", 줄목록(목록.body).map((k) => k.keyword).includes(키워드), false);
    });
  } finally {
    await 필터지우기(request, params.user1Password, 번호);
  }
});
