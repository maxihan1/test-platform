import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';
import { 내정보바꾸기, 추가정보되돌릴값, 추가정보만들기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-012',
  name: "추가 정보 이름 255자로 PATCH /api/v1/accounts/update_credentials 호출 시 추가 정보 이름이 255자로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    이름길이: z.number().int().describe('추가 정보 이름 글자 수 — 1~255').default(255),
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
    await test.step("추가 정보 이름 255자로 PATCH /api/v1/accounts/update_credentials 호출", async () => {
      const 바꾼 = await 내정보바꾸기(request, 토큰, { fields_attributes: 추가정보만들기(1, params.이름길이) });
      const 목록 = (바꾼.body.source as { fields?: { name?: unknown }[] } | undefined)?.fields ?? [];
      await verify("추가 정보 이름이 255자로 반환된다", [...String(목록[0]?.name ?? '')].length, params.이름길이);
    });
  } finally {
    if (읽음) await 내정보바꾸기(request, 토큰, { fields_attributes: 추가정보되돌릴값(원래) });
  }
});
