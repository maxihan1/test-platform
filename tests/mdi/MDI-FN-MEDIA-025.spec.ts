import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 무음wav } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-025',
  name: "wav 음성 업로드 시 미디어 type 이 audio 로 반환된다",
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
    await test.step('wav 음성 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 무음wav(), 'v2');
      미디어 = 올린.id;
      await verify('미디어 type 이 audio 로 반환된다', 올린.body.type, 'audio');
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
