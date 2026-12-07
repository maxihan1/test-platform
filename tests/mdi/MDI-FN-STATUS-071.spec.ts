import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-071',
  name: "status 와 첨부 · 인용 없이 POST /api/v1/statuses 호출 시 응답 코드가 422 로 반환된다",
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
    await test.step('status 와 첨부 · 인용 없이 POST /api/v1/statuses 호출', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: '', visibility: 'unlisted' });
      글 = 만든.id;
      await verify('응답 코드가 422 로 반환된다', 만든.status, 422);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
