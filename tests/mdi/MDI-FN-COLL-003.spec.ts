import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 컬렉션만들기, 컬렉션지우기 } from './helpers/api.helper.js';
import { 내컬렉션이름들 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-003',
  name: "sensitive 없이 컬렉션 만들기 시 컬렉션이 만들어지지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  const 이름 = 고유이름('coll');
  let 번호 = '';
  try {
    await test.step("sensitive 없이 컬렉션 만들기", async () => {
      번호 = (await 컬렉션만들기(request, params.user1Password, { name: 이름, discoverable: true })).id;
      const 이름들 = await 내컬렉션이름들(request, params.user1Password);
      await verify("컬렉션이 만들어지지 않는다", 이름들.includes(이름), false);
    });
  } finally {
    await 컬렉션지우기(request, params.user1Password, 번호);
  }
});
