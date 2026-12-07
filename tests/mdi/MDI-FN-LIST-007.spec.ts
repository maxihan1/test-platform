import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 리스트만들기, 리스트지우기 } from './helpers/api.helper.js';
import { 길이맞춘이름 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-LIST-007',
  name: "title 256자로 리스트 만들기 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    제목길이: z.number().int().min(1).describe('리스트 title 글자 수 — 1~256').default(256),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  try {
    await test.step("title 256자로 리스트 만들기", async () => {
      const 만든 = await 리스트만들기(request, params.user1Password, { title: 길이맞춘이름('list', params.제목길이) });
      번호 = 만든.id;
      await verify("응답 코드가 200 으로 반환된다", 만든.status, 200);
    });
  } finally {
    await 리스트지우기(request, params.user1Password, 번호);
  }
});
