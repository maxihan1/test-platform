import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 단색그림 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-017',
  name: "해상도 곱 33,177,601 이상 그림 업로드 시 미디어가 만들어지지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    가로: z.number().int().describe('그림 가로 픽셀 — 가로 × 세로 33,177,601 이상 · 40,000,000 이하').default(33_177_601),
    세로: z.number().int().describe('그림 세로 픽셀 — 가로 × 세로 33,177,601 이상 · 40,000,000 이하').default(1),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 미디어 = '';
  try {
    await test.step('해상도 곱 33,177,601 이상 그림 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 단색그림(params.가로, params.세로), 'v2');
      미디어 = 올린.id;
      const 번호없음 = await verify('미디어 id 가 반환되지 않는다', 미디어 === '', true);
      const 거절 = await verify('업로드 응답 코드가 400~499 로 반환된다', 올린.status >= 400 && 올린.status < 500, true);
      await verify('미디어가 만들어지지 않는다', 번호없음 && 거절, true);
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
