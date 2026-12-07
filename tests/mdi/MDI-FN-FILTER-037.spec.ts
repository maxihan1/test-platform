import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 인증머리 } from './helpers/api.helper.js';
import { 구버전필터만들기, 구버전필터지우기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-037',
  name: "내 구버전 필터를 DELETE /api/v1/filters/{id} 로 삭제 후 조회 시 삭제한 필터 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.user1Password);
  const 글 = 고유이름('phrase');
  let 번호 = '';
  try {
    await test.step("내 구버전 필터 생성", async () => {
      번호 = (await 구버전필터만들기(request, params.user1Password, { phrase: 글, context: ['home'] })).id;
      await verify('내 구버전 필터가 생성된다', 번호 === '', false, { blocker: true });
    });
    await test.step("내 구버전 필터를 DELETE /api/v1/filters/{id} 로 삭제 후 조회", async () => {
      await request.delete(`/api/v1/filters/${번호}`, { headers: 머리 });
      const 응답 = await request.get(`/api/v1/filters/${번호}`, { headers: 머리 });
      await verify("삭제한 필터 조회 응답 코드가 404 로 반환된다", 응답.status(), 404);
    });
  } finally {
    await 구버전필터지우기(request, params.user1Password, 번호, [글]);
  }
});
