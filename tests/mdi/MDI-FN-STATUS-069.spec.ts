import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글쓰기, 글지우기, 그림올리기, 미디어지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-069',
  name: "status 를 비우고 media_ids[] 로 글 작성 시 응답 코드가 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 미디어 = '';
  try {
    await test.step('첨부할 미디어 업로드', async () => {
      미디어 = (await 그림올리기(request, params.user1Password)).id;
      await verify('준비 미디어가 업로드된다', 미디어 !== '', true, { blocker: true });
    });
    await test.step('status 를 비우고 media_ids[] 로 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: '', media_ids: [미디어], visibility: 'unlisted' });
      글 = 만든.id;
      await verify('응답 코드가 200 으로 반환된다', 만든.status, 200);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
    if (글 === '') await 미디어지우기(request, params.user1Password, 미디어);
  }
});
