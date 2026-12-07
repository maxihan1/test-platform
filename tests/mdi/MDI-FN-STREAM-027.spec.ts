import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';
import { 스트림열기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-027',
  name: "user 스트림을 연 뒤 내 글 작성 시 스트림에 update 이벤트가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 글 = '';
  try {
    await test.step("user 스트림을 연 뒤 내 글 작성", async () => {
      const 스트림 = await 스트림열기('/api/v1/streaming/user', 토큰);
      try {
        await 스트림.기다리기(':)', 5_000);
        글 = (await 글쓰기(request, 토큰, { status: `qa 스트림 글 확인 ${고유이름('stream-027')}`, visibility: 'unlisted' })).id;
        await verify("스트림에 update 이벤트가 반환된다", await 스트림.기다리기('event: update', 10_000), true);
      } finally {
        스트림.닫기();
      }
    });
  } finally {
    await 글지우기(request, 토큰, 글);
  }
});
