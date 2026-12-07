import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 단색그림, 작은jpeg, 작은gif } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-023',
  name: "png · jpeg · gif 그림을 차례로 업로드 시 세 형식 모두 type 이 image 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 미디어들: string[] = [];
  try {
    await test.step('png · jpeg · gif 그림을 차례로 업로드', async () => {
      const png = await 파일올리기(request, params.user1Password, 단색그림(1, 1));
      const jpeg = await 파일올리기(request, params.user1Password, 작은jpeg());
      const gif = await 파일올리기(request, params.user1Password, 작은gif());
      for (const 올린 of [png, jpeg, gif]) if (올린.id !== '') 미디어들.push(올린.id);
      const 첫 = await verify('png 그림의 type 이 image 로 반환된다', png.body.type, 'image');
      const 둘 = await verify('jpeg 그림의 type 이 image 로 반환된다', jpeg.body.type, 'image');
      const 셋 = await verify('gif 그림의 type 이 image 로 반환된다', gif.body.type, 'image');
      await verify('세 형식 모두 type 이 image 로 반환된다', 첫 && 둘 && 셋, true);
    });
  } finally {
    for (const 번호 of 미디어들) await 미디어지우기(request, params.user1Password, 번호);
  }
});
