import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 웹소켓열리나 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-002',
  name: "access_token 쿼리로 /api/v1/streaming 에 WebSocket 연결 시 WebSocket 연결이 열린다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ params }) => {
  await test.step("access_token 쿼리로 /api/v1/streaming 에 WebSocket 연결", async () => {
    await verify("WebSocket 연결이 열린다", await 웹소켓열리나('/api/v1/streaming', params.user1Password, 10_000), true);
  });
});
