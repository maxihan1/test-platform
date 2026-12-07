import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림올리기, 미디어지우기, 인증머리, 고유이름 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-008',
  name: "내 미디어 description 을 PUT /api/v1/media/{id} 로 수정 시 description 이 바꾼 글로 반환된다",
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
    await test.step('내 미디어 description 을 PUT /api/v1/media/{id} 로 수정', async () => {
      const 설명 = 고유이름('alt');
      const 응답 = await request.put(`/api/v1/media/${미디어}`, { headers: 인증머리(params.user1Password), data: { description: 설명 } });
      const 몸 = (await 응답.json().catch(() => ({}))) as Record<string, unknown>;
      await verify('description 이 바꾼 글로 반환된다', 몸.description, 설명);
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
