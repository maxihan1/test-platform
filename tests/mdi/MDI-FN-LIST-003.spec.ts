import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 리스트만들기, 리스트지우기, 인증머리 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-LIST-003',
  name: "내 리스트로 GET /api/v1/lists/{id} 호출 시 리스트의 title 이 만든 이름으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 이름 = 고유이름('list');
  let 번호 = '';
  try {
    await test.step("내 리스트 생성", async () => {
      번호 = (await 리스트만들기(request, params.user1Password, { title: 이름 })).id;
      await verify('내 리스트가 생성된다', 번호 === '', false, { blocker: true });
    });
    await test.step("내 리스트로 GET /api/v1/lists/{id} 호출", async () => {
      const 받은 = await 응답읽기(await request.get(`/api/v1/lists/${번호}`, { headers: 인증머리(params.user1Password) }));
      await verify("리스트의 title 이 만든 이름으로 반환된다", 받은.body.title, 이름);
    });
  } finally {
    await 리스트지우기(request, params.user1Password, 번호);
  }
});
