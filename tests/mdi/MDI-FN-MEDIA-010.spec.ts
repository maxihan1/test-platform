import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림올리기, 미디어지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-010',
  name: "글에 붙기 전 내 미디어를 DELETE /api/v1/media/{id} 로 삭제 후 조회 시 삭제한 미디어 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 미디어 = '';
  try {
    await test.step('내 미디어 업로드', async () => {
      미디어 = (await 그림올리기(request, params.user1Password)).id;
      await verify('준비 미디어가 업로드된다', 미디어 !== '', true, { blocker: true });
    });
    await test.step('글에 붙기 전 내 미디어를 DELETE /api/v1/media/{id} 로 삭제 후 조회', async () => {
      const 삭제 = await request.delete(`/api/v1/media/${미디어}`, { headers: 인증머리(params.user1Password) });
      await verify('미디어 삭제 응답 코드가 200 으로 반환된다', 삭제.status(), 200, { blocker: true });
      const 번호 = 미디어;
      미디어 = '';
      const 조회 = await request.get(`/api/v1/media/${번호}`, { headers: 인증머리(params.user1Password) });
      await verify('삭제한 미디어 조회 응답 코드가 404 로 반환된다', 조회.status(), 404);
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
