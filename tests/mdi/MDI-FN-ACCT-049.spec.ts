import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 관계조회, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-049',
  name: "noisy_cho 번호로 GET /api/v1/accounts/relationships 호출 시 관계 응답에 muting_notifications 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 계정 = '';
  await test.step('noisy_cho 계정 번호 조회', async () => {
    계정 = await 계정번호(request, 'noisy_cho');
    await verify('noisy_cho 계정 번호가 조회된다', 계정 !== '', true, { blocker: true });
  });
  await test.step("noisy_cho 번호로 GET /api/v1/accounts/relationships 호출", async () => {
    const 관계 = await 관계조회(request, 토큰, 계정);
    await verify("관계 응답에 muting_notifications 가 반환된다", 'muting_notifications' in 관계.body, true);
  });
  await test.step("GET /api/v1/mutes 호출", async () => {
    const 응답 = await request.get('/api/v1/mutes?limit=80', { headers: 인증머리(토큰) });
    const 목록 = (await 응답.json()) as Record<string, unknown>[];
    await verify("뮤트 목록 계정에 muting_notifications 가 반환되지 않는다", 목록.some((항목) => 'muting_notifications' in 항목), false);
  });
});
