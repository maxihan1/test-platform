import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-075',
  name: "없는 글 번호를 in_reply_to_id 로 글 작성 시 응답 코드가 404 이고 error 가 \"답장하려는 게시물이 존재하지 않습니다.\" 로 반환된다",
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
  try {
    await test.step('없는 글 번호를 in_reply_to_id 로 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('reply'), in_reply_to_id: '1', visibility: 'unlisted' });
      글 = 만든.id;
      const 코드 = await verify('답글 작성 응답 코드가 404 로 반환된다', 만든.status, 404);
      const 오류 = await verify('error 가 "답장하려는 게시물이 존재하지 않습니다." 로 반환된다', 만든.body.error === '답장하려는 게시물이 존재하지 않습니다.', true);
      await verify('응답 코드가 404 이고 error 가 "답장하려는 게시물이 존재하지 않습니다." 로 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
