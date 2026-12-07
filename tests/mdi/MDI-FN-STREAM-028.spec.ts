import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 스트림열기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-028',
  name: "public 스트림을 20초 동안 읽기 시 스트림에 :thump 줄이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ params }) => {
  await test.step("public 스트림을 20초 동안 읽기", async () => {
    const 스트림 = await 스트림열기('/api/v1/streaming/public', params.user1Password);
    try {
      await verify("스트림에 :thump 줄이 반환된다", await 스트림.기다리기(':thump', 20_000), true);
    } finally {
      스트림.닫기();
    }
  });
});
