import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 그림올리기, 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-114',
  name: "내 글에 이미 붙은 미디어를 media_ids[] 로 새 글 작성 시 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 새글 = '';
  let 미디어 = '';
  try {
    await test.step('미디어를 붙인 내 글 작성', async () => {
      미디어 = (await 그림올리기(request, params.user1Password)).id;
      await verify('준비 미디어가 업로드된다', 미디어 !== '', true, { blocker: true });
      글 = (await 글쓰기(request, params.user1Password, { status: 고유이름('media'), media_ids: [미디어], visibility: 'unlisted' })).id;
      await verify('미디어를 붙인 준비 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('내 글에 이미 붙은 미디어를 media_ids[] 로 새 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('media'), media_ids: [미디어], visibility: 'unlisted' });
      새글 = 만든.id;
      await verify('응답 코드가 422 로 반환된다', 만든.status, 422);
    });
  } finally {
    await 글지우기(request, params.user1Password, 새글);
    await 글지우기(request, params.user1Password, 글);
  }
});
