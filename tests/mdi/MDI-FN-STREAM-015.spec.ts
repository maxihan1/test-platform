import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 스트림열기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-015',
  name: "일반 회원 토큰으로 GET /api/v1/streaming/hashtag/local?tag=카페 연결 시 Content-Type 헤더가 text/event-stream 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ params }) => {
  await test.step("일반 회원 토큰으로 GET /api/v1/streaming/hashtag/local?tag=카페 연결", async () => {
    const 스트림 = await 스트림열기(`/api/v1/streaming/hashtag/local?tag=${encodeURIComponent('카페')}`, params.user1Password);
    스트림.닫기();
    await verify("Content-Type 헤더가 text/event-stream 으로 반환된다", 스트림.contentType.split(';')[0]?.trim(), 'text/event-stream');
  });
});
