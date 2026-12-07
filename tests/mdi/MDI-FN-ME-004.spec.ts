import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정 } from './helpers/api.helper.js';
import { 내정보바꾸기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-004',
  name: "note 를 바꿔 PATCH /api/v1/accounts/update_credentials 호출 후 내 계정 조회 시 내 계정의 note 가 바꾼 값으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    자기소개: z.string().min(1).describe('바꿀 자기소개 — 500자 이하').default('qa 자기소개 바꾸기 확인'),
  }),
  expected: null,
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
    await test.step("note 를 바꿔 PATCH /api/v1/accounts/update_credentials 호출 후 내 계정 조회", async () => {
      await 내정보바꾸기(request, 토큰, { note: params.자기소개 });
      const 나 = await 내계정(request, 토큰);
      await verify("내 계정의 note 가 바꾼 값으로 반환된다", (나.body.source as { note?: unknown } | undefined)?.note, params.자기소개);
    });
  } finally {
    if (원래 !== undefined) await 내정보바꾸기(request, 토큰, { note: 원래 });
  }
});
