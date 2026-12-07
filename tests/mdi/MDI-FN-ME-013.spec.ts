import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';
import { 내정보바꾸기, 추가정보되돌릴값, 추가정보만들기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-013',
  name: "추가 정보 이름 256자로 PATCH /api/v1/accounts/update_credentials 호출 시 응답 코드 200 과 255자로 자른 이름이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    이름길이: z.number().int().describe('추가 정보 이름 글자 수 — 256 이상').default(256),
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
    await test.step("추가 정보 이름 256자로 PATCH /api/v1/accounts/update_credentials 호출", async () => {
      const 바꾼 = await 내정보바꾸기(request, 토큰, { fields_attributes: 추가정보만들기(1, params.이름길이) });
      const 목록 = (바꾼.body.source as { fields?: { name?: unknown }[] } | undefined)?.fields ?? [];
      const 코드 = await verify('추가 정보 변경 응답 코드가 200 으로 반환된다', 바꾼.status, 200);
      const 길이 = await verify('추가 정보 이름이 255자로 잘려 반환된다', [...String(목록[0]?.name ?? '')].length, 255);
      await verify("응답 코드 200 과 255자로 자른 이름이 반환된다", 코드 && 길이, true);
    });
  } finally {
    if (읽음) await 내정보바꾸기(request, 토큰, { fields_attributes: 추가정보되돌릴값(원래) });
  }
});
