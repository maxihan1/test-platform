import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글자만들기, 프로필바꾸기, 프로필조회 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-014',
  name: "avatar_description 150자로 PATCH /api/v1/profile 호출 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().describe('프로필 사진 설명 글자 수 — 1~150').default(150),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 원래: string | undefined;
  try {
    await test.step('편집용 프로필의 지금 사진 설명 조회', async () => {
      const 프로필 = await 프로필조회(request, 토큰);
      원래 = String(프로필.body.avatar_description ?? '');
      await verify('편집용 프로필이 조회된다', 프로필.status, 200, { blocker: true });
    });
    await test.step("avatar_description 150자로 PATCH /api/v1/profile 호출", async () => {
      const 바꾼 = await 프로필바꾸기(request, 토큰, { avatar_description: 글자만들기(params.글자수) });
      await verify("응답 코드가 200 으로 반환된다", 바꾼.status, 200);
    });
  } finally {
    if (원래 !== undefined) await 프로필바꾸기(request, 토큰, { avatar_description: 원래 });
  }
});
