import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 단색그림 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-003',
  name: "focus=0.5,-0.5 로 그림 업로드 시 meta.focus 의 x 가 0.5 · y 가 -0.5 로 반환된다",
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
    await test.step('focus=0.5,-0.5 로 그림 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 단색그림(1, 1), 'v2', { focus: '0.5,-0.5' });
      미디어 = 올린.id;
      const 정보 = (올린.body.meta ?? {}) as Record<string, unknown>;
      const 초점 = (정보.focus ?? {}) as Record<string, unknown>;
      const 가로 = await verify('meta.focus 의 x 가 0.5 로 반환된다', 초점.x, 0.5);
      const 세로 = await verify('meta.focus 의 y 가 -0.5 로 반환된다', 초점.y, -0.5);
      await verify('meta.focus 의 x 가 0.5 · y 가 -0.5 로 반환된다', 가로 && 세로, true);
    });
  } finally {
    await 미디어지우기(request, params.user1Password, 미디어);
  }
});
