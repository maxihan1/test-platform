import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 프로필바꾸기, 프로필조회 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-018',
  name: "show_media 를 바꿔 PATCH /api/v1/profile 호출 후 GET /api/v1/profile 조회 시 show_media 가 바꾼 값으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 원래: boolean | undefined;
  try {
    await test.step('편집용 프로필의 지금 show_media 조회', async () => {
      const 프로필 = await 프로필조회(request, 토큰);
      원래 = typeof 프로필.body.show_media === 'boolean' ? 프로필.body.show_media : undefined;
      await verify('show_media 가 참 거짓 값으로 조회된다', 원래 !== undefined, true, { blocker: true });
    });
    await test.step("show_media 를 바꿔 PATCH /api/v1/profile 호출 후 GET /api/v1/profile 조회", async () => {
      const 바꿀값 = 원래 !== true;
      await 프로필바꾸기(request, 토큰, { show_media: 바꿀값 });
      const 프로필 = await 프로필조회(request, 토큰);
      await verify("show_media 가 바꾼 값으로 반환된다", 프로필.body.show_media, 바꿀값);
    });
  } finally {
    if (원래 !== undefined) await 프로필바꾸기(request, 토큰, { show_media: 원래 });
  }
});
