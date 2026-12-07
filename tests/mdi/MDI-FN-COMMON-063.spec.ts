import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리, 내계정 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-063',
  name: "display_name 41자로 PATCH /api/v1/accounts/update_credentials 호출 시 details.display_name 의 description 이 빈 글이 아닌 문구로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 원래이름 = '';
  await test.step('내 계정 표시 이름 조회', async () => {
    const 나 = await 내계정(request, params.user1Password);
    원래이름 = typeof 나.body.display_name === 'string' ? 나.body.display_name : '';
    await verify('내 계정이 조회된다', 나.status, 200, { blocker: true });
  });
  let 바뀜 = false;
  try {
    await test.step("display_name 41자로 PATCH /api/v1/accounts/update_credentials 호출", async () => {
      const 응답 = await request.patch('/api/v1/accounts/update_credentials', { headers: 인증머리(params.user1Password), data: { display_name: '가'.repeat(41) } });
      바뀜 = 응답.status() === 200;
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      const 상세 = (몸.details as Record<string, Array<Record<string, unknown>>> | undefined)?.display_name;
      await verify("details.display_name 의 description 이 빈 글이 아닌 문구로 반환된다", typeof 상세?.[0]?.description === 'string' && 상세[0].description !== '', true);
    });
  } finally {
    if (바뀜) await request.patch('/api/v1/accounts/update_credentials', { headers: 인증머리(params.user1Password), data: { display_name: 원래이름 } });
  }
});
