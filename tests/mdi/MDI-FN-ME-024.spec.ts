import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-024',
  name: "GET /api/v1/preferences 호출 시 응답에 posting:default:visibility 와 reading:expand:media 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("GET /api/v1/preferences 호출", async () => {
    const 응답 = await request.get('/api/v1/preferences', { headers: 인증머리(params.user1Password) });
    const 몸 = (await 응답.json()) as Record<string, unknown>;
    const 공개 = await verify('응답에 posting:default:visibility 가 반환된다', 'posting:default:visibility' in 몸, true);
    const 미디어 = await verify('응답에 reading:expand:media 가 반환된다', 'reading:expand:media' in 몸, true);
    await verify("응답에 posting:default:visibility 와 reading:expand:media 가 반환된다", 공개 && 미디어, true);
  });
});
