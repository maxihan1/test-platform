import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 그림올리기, 미디어지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-027',
  name: "글에 붙은 내 미디어를 DELETE /api/v1/media/{id} 로 삭제 시 응답 코드가 422 이고 error 가 \"Media attachment is currently used by a status\" 로 반환된다",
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
  let 미디어 = '';
  try {
    await test.step('내 미디어를 붙인 글 작성', async () => {
      미디어 = (await 그림올리기(request, params.user1Password)).id;
      await verify('준비 미디어가 업로드된다', 미디어 !== '', true, { blocker: true });
      글 = (await 글쓰기(request, params.user1Password, { status: 고유이름('media'), media_ids: [미디어], visibility: 'unlisted' })).id;
      await verify('미디어를 붙인 준비 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('글에 붙은 내 미디어를 DELETE /api/v1/media/{id} 로 삭제', async () => {
      const 응답 = await request.delete(`/api/v1/media/${미디어}`, { headers: 인증머리(params.user1Password) });
      const 몸 = (await 응답.json().catch(() => ({}))) as Record<string, unknown>;
      const 코드 = await verify('미디어 삭제 응답 코드가 422 로 반환된다', 응답.status(), 422);
      const 오류 = await verify('error 가 "Media attachment is currently used by a status" 로 반환된다', 몸.error, 'Media attachment is currently used by a status');
      await verify('응답 코드가 422 이고 error 가 "Media attachment is currently used by a status" 로 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
    if (글 === '') await 미디어지우기(request, params.user1Password, 미디어);
  }
});
