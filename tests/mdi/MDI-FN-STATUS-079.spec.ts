import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-079',
  name: "내 비공개 글을 인용해 visibility=public 글 작성 시 인용 글의 visibility 가 private 으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 인용 = '';
  try {
    await test.step('내 비공개 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('status'), visibility: 'private' });
      글 = 만든.id;
      await verify('내 비공개 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('내 비공개 글을 인용해 visibility=public 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('quote'), quoted_status_id: 글, visibility: 'public' });
      인용 = 만든.id;
      await verify('인용 글의 visibility 가 private 으로 반환된다', 만든.body.visibility, 'private');
    });
  } finally {
    await 글지우기(request, params.user1Password, 인용);
    await 글지우기(request, params.user1Password, 글);
  }
});
