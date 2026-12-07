import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 시험동영상 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-019',
  name: "해상도 곱 8,294,400 동영상 업로드 시 미디어가 만들어진다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 미디어 = '';
  try {
    await test.step('해상도 곱 8,294,400 동영상 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 시험동영상('4K'), 'v2');
      미디어 = 올린.id;
      await verify('미디어가 만들어진다', 미디어 !== '', true);
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
