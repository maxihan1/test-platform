import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';
import { 응답읽기, 태그추천취소, 태그이름 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-020',
  name: "추천한 태그에 POST /api/v1/tags/{id}/unfeature 호출 시 응답의 featuring 이 false 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.user1Password);
  const 이름 = 태그이름();
  try {
    await test.step("새 태그 추천", async () => {
      const 받은 = await 응답읽기(await request.post(`/api/v1/tags/${이름}/feature`, { headers: 머리 }));
      await verify('새 태그가 추천된다', 받은.body.featuring, true, { blocker: true });
    });
    await test.step("추천한 태그에 POST /api/v1/tags/{id}/unfeature 호출", async () => {
      const 받은 = await 응답읽기(await request.post(`/api/v1/tags/${이름}/unfeature`, { headers: 머리 }));
      await verify("응답의 featuring 이 false 로 반환된다", 받은.body.featuring, false);
    });
  } finally {
    await 태그추천취소(request, params.user1Password, 이름);
  }
});
