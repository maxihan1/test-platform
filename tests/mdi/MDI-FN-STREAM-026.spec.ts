import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 인증머리 } from './helpers/api.helper.js';
import { 스트림열기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STREAM-026',
  name: "user 스트림을 연 뒤 두 번째 사용자가 내 글 즐겨찾기 시 스트림에 notification 이벤트가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 글 = '';
  try {
    await test.step('내 글 작성', async () => {
      글 = (await 글쓰기(request, 토큰, { status: `qa 스트림 알림 확인 ${고유이름('stream-026')}`, visibility: 'unlisted' })).id;
      await verify('작성한 글 번호가 반환된다', 글 !== '', true, { blocker: true });
    });
    await test.step("user 스트림을 연 뒤 두 번째 사용자가 내 글 즐겨찾기", async () => {
      const 스트림 = await 스트림열기('/api/v1/streaming/user', 토큰);
      try {
        await 스트림.기다리기(':)', 5_000);
        await request.post(`/api/v1/statuses/${글}/favourite`, { headers: 인증머리(params.user2Password) });
        await verify("스트림에 notification 이벤트가 반환된다", await 스트림.기다리기('event: notification', 10_000), true);
      } finally {
        스트림.닫기();
      }
    });
  } finally {
    await 글지우기(request, 토큰, 글);
  }
});
