import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 인증머리 } from './helpers/api.helper.js';
import { 구버전필터만들기, 구버전필터지우기, 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-031',
  name: "phrase · context[]=home 으로 POST /api/v1/filters 호출 후 조회 시 만든 구버전 필터의 phrase 가 보낸 글로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 글 = 고유이름('phrase');
  let 번호 = '';
  try {
    await test.step("phrase · context[]=home 으로 POST /api/v1/filters 호출 후 조회", async () => {
      번호 = (await 구버전필터만들기(request, params.user1Password, { phrase: 글, context: ['home'] })).id;
      const 받은 = await 응답읽기(await request.get(`/api/v1/filters/${번호}`, { headers: 인증머리(params.user1Password) }));
      await verify("만든 구버전 필터의 phrase 가 보낸 글로 반환된다", 받은.body.phrase, 글);
    });
  } finally {
    await 구버전필터지우기(request, params.user1Password, 번호, [글]);
  }
});
