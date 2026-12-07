import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림올리기, 미디어지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-028',
  name: "두 번째 사용자 미디어로 GET /api/v1/media/{id} 호출 시 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 미디어 = '';
  try {
    await test.step('두 번째 사용자 미디어 업로드', async () => {
      미디어 = (await 그림올리기(request, params.user2Password)).id;
      await verify('두 번째 사용자 미디어가 업로드된다', 미디어 !== '', true, { blocker: true });
    });
    await test.step('두 번째 사용자 미디어로 GET /api/v1/media/{id} 호출', async () => {
      const 응답 = await request.get(`/api/v1/media/${미디어}`, { headers: 인증머리(params.user1Password) });
      await verify('응답 코드가 404 로 반환된다', 응답.status(), 404);
    });
  } finally {
    await 미디어지우기(request, params.user2Password, 미디어);
  }
});
