import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';
import { 글자만들기, 내정보바꾸기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-008',
  name: "note 500자로 PATCH /api/v1/accounts/update_credentials 호출 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().describe('자기소개 글자 수 — 1~500').default(500),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 원래: string | undefined;
  try {
    await test.step('내 계정의 지금 자기소개 조회', async () => {
      const 나 = await 내계정(request, 토큰);
      원래 = String((나.body.source as { note?: unknown } | undefined)?.note ?? '');
      await verify('내 계정이 조회된다', 나.status, 200, { blocker: true });
    });
    await test.step("note 500자로 PATCH /api/v1/accounts/update_credentials 호출", async () => {
      const 바꾼 = await 내정보바꾸기(request, 토큰, { note: 글자만들기(params.글자수) });
      await verify("응답 코드가 200 으로 반환된다", 바꾼.status, 200);
    });
  } finally {
    if (원래 !== undefined) await 내정보바꾸기(request, 토큰, { note: 원래 });
  }
});
