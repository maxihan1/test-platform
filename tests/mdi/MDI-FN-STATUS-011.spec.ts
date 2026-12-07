import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-011',
  name: "내 글을 DELETE /api/v1/statuses/{id} 로 삭제 시 삭제 응답의 text 에 원문이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  const 원문 = 고유이름('status');
  try {
    await test.step('준비 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 원문, visibility: 'unlisted' });
      글 = 만든.id;
      await verify('준비 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('내 글을 DELETE /api/v1/statuses/{id} 로 삭제', async () => {
      const 응답 = await request.delete(`/api/v1/statuses/${글}`, { headers: 인증머리(params.user1Password) });
      if (응답.status() === 200) 글 = '';
      const 몸 = (await 응답.json().catch(() => ({}))) as Record<string, unknown>;
      await verify('삭제 응답의 text 에 원문이 반환된다', 몸.text, 원문);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
