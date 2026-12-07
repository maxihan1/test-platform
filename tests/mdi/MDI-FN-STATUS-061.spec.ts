import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-061',
  name: "링크 없는 글 작성 시 글 객체의 card 가 null 로 반환된다",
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
    await test.step('링크 없는 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('nolink'), visibility: 'unlisted' });
      글 = 만든.id;
      await verify('작성 응답 코드가 200 으로 반환된다', 만든.status, 200, { blocker: true });
      await verify('글 객체의 card 가 null 로 반환된다', 만든.body.card === null, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
