import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 컬렉션만들기, 컬렉션지우기 } from './helpers/api.helper.js';
import { 길이맞춘이름, 내컬렉션이름들 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-021',
  name: "name 41자로 컬렉션 만들기 시 컬렉션이 만들어지지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(1).describe('컬렉션 name 글자 수 — 41 이상').default(41),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  const 이름 = 길이맞춘이름('coll', params.글자수);
  let 번호 = '';
  try {
    await test.step("name 41자로 컬렉션 만들기", async () => {
      const 만든 = await 컬렉션만들기(request, params.user1Password, { name: 이름, sensitive: false, discoverable: true });
      번호 = 만든.id;
      await verify("컬렉션이 만들어지지 않는다", (await 내컬렉션이름들(request, params.user1Password)).includes(이름), false);
    });
  } finally {
    await 컬렉션지우기(request, params.user1Password, 번호);
  }
});
