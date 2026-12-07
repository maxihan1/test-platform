import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 크기맞춘동영상 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-018',
  name: "103,809,025바이트 동영상 업로드 시 미디어가 만들어지지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    바이트: z.number().int().describe('동영상 파일 크기 바이트 — 103,809,025~110,000,000바이트').default(103_809_025),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 미디어 = '';
  try {
    await test.step('103,809,025바이트 동영상 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 크기맞춘동영상(params.바이트), 'v2');
      미디어 = 올린.id;
      const 번호없음 = await verify('미디어 id 가 반환되지 않는다', 미디어 === '', true);
      const 거절 = await verify('업로드 응답 코드가 400~499 로 반환된다', 올린.status >= 400 && 올린.status < 500, true);
      await verify('미디어가 만들어지지 않는다', 번호없음 && 거절, true);
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
