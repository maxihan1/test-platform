import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 단색그림 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-004',
  name: "작은 PNG 로 POST /api/v1/media 업로드 시 응답에 미디어 id 와 url 이 반환된다",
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
    await test.step('작은 PNG 로 POST /api/v1/media 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 단색그림(1, 1), 'v1');
      미디어 = 올린.id;
      const 번호 = await verify('응답에 미디어 id 가 반환된다', 미디어 !== '', true);
      const 주소 = await verify('응답에 미디어 url 이 반환된다', typeof 올린.body.url === 'string' && 올린.body.url !== '', true);
      await verify('응답에 미디어 id 와 url 이 반환된다', 번호 && 주소, true);
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
