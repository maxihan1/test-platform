import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림올리기, 미디어지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-013',
  name: "description 10,001자로 PUT /api/v1/media/{id} 수정 시 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    설명글자수: z.number().int().describe('미디어 설명 글자 수 — 10,001~20,000자').default(10_001),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 미디어 = '';
  try {
    await test.step('내 미디어 업로드', async () => {
      미디어 = (await 그림올리기(request, params.user1Password)).id;
      await verify('준비 미디어가 업로드된다', 미디어 !== '', true, { blocker: true });
    });
    await test.step('description 10,001자로 PUT /api/v1/media/{id} 수정', async () => {
      const 응답 = await request.put(`/api/v1/media/${미디어}`, { headers: 인증머리(params.user1Password), data: { description: '가'.repeat(params.설명글자수) } });
      await verify('응답 코드가 422 로 반환된다', 응답.status(), 422);
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
