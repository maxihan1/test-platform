import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 리스트만들기, 리스트지우기 } from './helpers/api.helper.js';
import { 스트림열기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-019',
  name: "일반 회원 토큰으로 GET /api/v1/streaming/list?list={id} 연결 시 Content-Type 헤더가 text/event-stream 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 리스트 = '';
  try {
    await test.step('내 리스트 만들기', async () => {
      리스트 = (await 리스트만들기(request, 토큰, { title: 고유이름('stream-019') })).id;
      await verify('만든 리스트 번호가 반환된다', 리스트 !== '', true, { blocker: true });
    });
    await test.step("일반 회원 토큰으로 GET /api/v1/streaming/list?list={id} 연결", async () => {
      const 스트림 = await 스트림열기(`/api/v1/streaming/list?list=${리스트}`, 토큰);
      스트림.닫기();
      await verify("Content-Type 헤더가 text/event-stream 으로 반환된다", 스트림.contentType.split(';')[0]?.trim(), 'text/event-stream');
    });
  } finally {
    await 리스트지우기(request, 토큰, 리스트);
  }
});
