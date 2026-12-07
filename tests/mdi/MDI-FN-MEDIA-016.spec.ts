import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 단색그림 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-016',
  name: "해상도 곱 33,177,600 그림 업로드 시 미디어가 만들어진다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    가로: z.number().int().describe('그림 가로 픽셀 — 가로 × 세로 33,177,600 이하').default(7680),
    세로: z.number().int().describe('그림 세로 픽셀 — 가로 × 세로 33,177,600 이하').default(4320),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 미디어 = '';
  try {
    await test.step('해상도 곱 33,177,600 그림 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 단색그림(params.가로, params.세로), 'v2');
      미디어 = 올린.id;
      await verify('미디어가 만들어진다', 미디어 !== '', true);
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
