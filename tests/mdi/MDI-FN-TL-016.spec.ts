import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 마커조회 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-TL-016',
  name: "timeline[]=home 으로 GET /api/v1/markers 호출 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step('timeline[]=home 으로 GET /api/v1/markers 호출', async () => {
    const 조회 = await 마커조회(request, params.user1Password);
    await verify('응답 코드가 200 으로 반환된다', 조회.status, 200);
  });
});
