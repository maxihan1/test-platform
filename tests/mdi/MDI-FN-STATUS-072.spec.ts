import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-072',
  name: "status 를 비우고 spoiler_text 만 담아 글 작성 시 글 본문에 공개 경고문 글이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 경고문 = 고유이름('spoiler');
  let 글 = '';
  try {
    await test.step('status 를 비우고 spoiler_text 만 담아 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: '', spoiler_text: 경고문, visibility: 'unlisted' });
      글 = 만든.id;
      await verify('글 본문에 공개 경고문 글이 반환된다', String(만든.body.content ?? '').includes(경고문), true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
