import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';
import { 글조회 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-001',
  name: "POST /api/v1/statuses 로 글 작성 후 조회 · 삭제 · 다시 조회 시 작성한 글이 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 원문 = 고유이름('status');
  let 글 = '';
  try {
    await test.step('POST /api/v1/statuses 로 글 작성 후 조회 · 삭제 · 다시 조회', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 원문, visibility: 'unlisted' });
      글 = 만든.id;
      await verify('글이 작성된다', 글 !== '', true, { blocker: true });
      const 조회 = await 글조회(request, params.user1Password, 글);
      const 조회됨 = await verify('작성한 글이 조회된다', 조회.status === 200 && String(조회.body.content ?? '').includes(원문), true);
      const 삭제코드 = await 글지우기(request, params.user1Password, 글);
      if (삭제코드 === 200) 글 = '';
      const 다시 = await 글조회(request, params.user1Password, 만든.id);
      const 없음 = await verify('삭제 뒤 조회 응답 코드가 404 로 반환된다', 다시.status, 404);
      await verify('작성한 글이 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다', 조회됨 && 없음, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
