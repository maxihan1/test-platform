import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리, 고유이름, 리스트만들기, 리스트지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-005',
  name: "내 리스트를 DELETE /api/v1/lists/{id} 로 삭제 시 본문 없는 성공 응답이 200 과 {} 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  try {
    await test.step('내 리스트 만들기', async () => {
      const 리스트 = await 리스트만들기(request, params.user1Password, { title: 고유이름('삭제') });
      번호 = 리스트.id;
      await verify('준비한 대상 번호가 조회된다', 번호 === '', false, { blocker: true });
    });
    await test.step("내 리스트를 DELETE /api/v1/lists/{id} 로 삭제", async () => {
      const 응답 = await request.delete(`/api/v1/lists/${번호}`, { headers: 인증머리(params.user1Password) });
      const 코드 = await verify('삭제 응답 코드가 200 으로 반환된다', 응답.status(), 200);
      const 본문 = await verify('삭제 응답 본문이 {} 로 반환된다', JSON.stringify(await 응답.json()), '{}');
      await verify("본문 없는 성공 응답이 200 과 {} 로 반환된다", 코드 && 본문, true);
    });
  } finally {
    await 리스트지우기(request, params.user1Password, 번호);
  }
});
