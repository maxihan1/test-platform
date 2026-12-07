import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 단색그림 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-001',
  name: "작은 PNG 로 POST /api/v2/media 업로드 시 응답 코드가 200 또는 202 이고 미디어 id 가 반환된다",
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
    await test.step('작은 PNG 로 POST /api/v2/media 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 단색그림(1, 1), 'v2');
      미디어 = 올린.id;
      const 코드 = await verify('응답 코드가 200 또는 202 로 반환된다', [200, 202].includes(올린.status), true);
      const 번호 = await verify('미디어 id 가 반환된다', 미디어 !== '', true);
      await verify('응답 코드가 200 또는 202 이고 미디어 id 가 반환된다', 코드 && 번호, true);
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
