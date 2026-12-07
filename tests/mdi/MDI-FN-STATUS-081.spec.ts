import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-081',
  name: "spoiler_text 를 담아 글 작성 시 글의 sensitive 가 true 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  try {
    await test.step('spoiler_text 를 담아 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('cw'), spoiler_text: '공개 경고문', visibility: 'unlisted' });
      글 = 만든.id;
      await verify('글의 sensitive 가 true 로 반환된다', 만든.body.sensitive, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
