import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';
import { 내정보바꾸기, 추가정보되돌릴값, 추가정보만들기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-010',
  name: "fields_attributes 4개로 PATCH /api/v1/accounts/update_credentials 호출 시 프로필 추가 정보 4개가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    개수: z.number().int().describe('프로필 추가 정보 개수 — 1~4').default(4),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 원래: unknown;
  let 읽음 = false;
  try {
    await test.step('내 계정의 지금 추가 정보 조회', async () => {
      const 나 = await 내계정(request, 토큰);
      원래 = (나.body.source as { fields?: unknown } | undefined)?.fields;
      읽음 = 나.status === 200;
      await verify('내 계정이 조회된다', 나.status, 200, { blocker: true });
    });
    await test.step("fields_attributes 4개로 PATCH /api/v1/accounts/update_credentials 호출", async () => {
      const 바꾼 = await 내정보바꾸기(request, 토큰, { fields_attributes: 추가정보만들기(params.개수) });
      const 목록 = (바꾼.body.source as { fields?: unknown } | undefined)?.fields;
      await verify("프로필 추가 정보 4개가 반환된다", Array.isArray(목록) ? 목록.length : 0, params.개수);
    });
  } finally {
    if (읽음) await 내정보바꾸기(request, 토큰, { fields_attributes: 추가정보되돌릴값(원래) });
  }
});
