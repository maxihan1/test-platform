import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 크기맞춘그림 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-014',
  name: "16,777,216바이트 그림 업로드 시 미디어가 만들어진다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    바이트: z.number().int().describe('그림 파일 크기 바이트 — 1,000~16,777,216바이트').default(16_777_216),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 미디어 = '';
  try {
    await test.step('16,777,216바이트 그림 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 크기맞춘그림(params.바이트), 'v2');
      미디어 = 올린.id;
      await verify('미디어가 만들어진다', 미디어 !== '', true);
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
