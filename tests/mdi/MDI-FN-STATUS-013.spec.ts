import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 그림올리기, 미디어지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-013',
  name: "첨부가 있는 내 글을 delete_media=true 로 삭제 후 첨부 조회 시 첨부 미디어 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 미디어 = '';
  let 첨부삭제됨 = false;
  try {
    await test.step('첨부가 있는 글 작성', async () => {
      미디어 = (await 그림올리기(request, params.user1Password)).id;
      await verify('준비 미디어가 업로드된다', 미디어 !== '', true, { blocker: true });
      글 = (await 글쓰기(request, params.user1Password, { status: 고유이름('media'), media_ids: [미디어], visibility: 'unlisted' })).id;
      await verify('첨부가 있는 준비 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('첨부가 있는 내 글을 delete_media=true 로 삭제 후 첨부 조회', async () => {
      const 삭제 = await request.delete(`/api/v1/statuses/${글}?delete_media=true`, { headers: 인증머리(params.user1Password) });
      await verify('글 삭제 응답 코드가 200 으로 반환된다', 삭제.status(), 200, { blocker: true });
      글 = '';
      첨부삭제됨 = true;
      const 조회 = await request.get(`/api/v1/media/${미디어}`, { headers: 인증머리(params.user1Password) });
      await verify('첨부 미디어 조회 응답 코드가 404 로 반환된다', 조회.status(), 404);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
    if (!첨부삭제됨) await 미디어지우기(request, params.user1Password, 미디어);
  }
});
