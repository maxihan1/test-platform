import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 컬렉션만들기, 컬렉션지우기 } from './helpers/api.helper.js';
import { 길이맞춘이름 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-022',
  name: "description 100자로 컬렉션 만들기 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(1).describe('컬렉션 description 글자 수 — 1~100').default(100),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  const 이름 = 고유이름('coll');
  let 번호 = '';
  try {
    await test.step("description 100자로 컬렉션 만들기", async () => {
      const 만든 = await 컬렉션만들기(request, params.user1Password, { name: 이름, sensitive: false, discoverable: true, description: 길이맞춘이름('desc', params.글자수) });
      번호 = 만든.id;
      await verify("응답 코드가 200 으로 반환된다", 만든.status, 200);
    });
  } finally {
    await 컬렉션지우기(request, params.user1Password, 번호);
  }
});
