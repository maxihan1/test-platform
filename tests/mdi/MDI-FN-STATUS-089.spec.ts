import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 그림올리기, 미디어지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-089',
  name: "두 번째 사용자가 올린 미디어를 media_ids[] 로 글 작성 시 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 미디어 = '';
  try {
    await test.step('두 번째 사용자 미디어 업로드', async () => {
      미디어 = (await 그림올리기(request, params.user2Password)).id;
      await verify('두 번째 사용자 미디어가 업로드된다', 미디어 !== '', true, { blocker: true });
    });
    await test.step('두 번째 사용자가 올린 미디어를 media_ids[] 로 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('media'), media_ids: [미디어], visibility: 'unlisted' });
      글 = 만든.id;
      await verify('응답 코드가 422 로 반환된다', 만든.status, 422);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
    await 미디어지우기(request, params.user2Password, 미디어);
  }
});
