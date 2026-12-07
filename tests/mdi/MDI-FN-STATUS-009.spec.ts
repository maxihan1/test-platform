import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 인증머리 } from './helpers/api.helper.js';
import { 글조회 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-009',
  name: "내 글을 PUT /api/v1/statuses/{id} 로 수정 후 조회 시 글 내용이 수정한 글로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  const 수정글 = 고유이름('edited');
  try {
    await test.step('준비 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('status'), visibility: 'unlisted' });
      글 = 만든.id;
      await verify('준비 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('내 글을 PUT /api/v1/statuses/{id} 로 수정 후 조회', async () => {
      const 응답 = await request.put(`/api/v1/statuses/${글}`, { headers: 인증머리(params.user1Password), data: { status: 수정글 } });
      await verify('수정 응답 코드가 200 으로 반환된다', 응답.status(), 200, { blocker: true });
      const 조회 = await 글조회(request, params.user1Password, 글);
      await verify('글 내용이 수정한 글로 반환된다', String(조회.body.content ?? '').includes(수정글), true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
