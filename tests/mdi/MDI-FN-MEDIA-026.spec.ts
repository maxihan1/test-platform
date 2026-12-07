import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 글자파일 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-MEDIA-026',
  name: "글자 파일을 POST /api/v2/media 로 업로드 시 응답 코드가 422 이고 error 가 \"File type of uploaded media could not be verified\" 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  const 미디어들: string[] = [];
  try {
    await test.step('글자 파일을 POST /api/v2/media 로 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 글자파일(), 'v2');
      if (올린.id !== '') 미디어들.push(올린.id);
      const 코드 = await verify('업로드 응답 코드가 422 로 반환된다', 올린.status, 422);
      const 오류 = await verify('error 가 "File type of uploaded media could not be verified" 로 반환된다', 올린.body.error, 'File type of uploaded media could not be verified');
      await verify('응답 코드가 422 이고 error 가 "File type of uploaded media could not be verified" 로 반환된다', 코드 && 오류, true);
    });
    await test.step('글자 파일을 POST /api/v1/media 로 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 글자파일(), 'v1');
      if (올린.id !== '') 미디어들.push(올린.id);
      await verify('POST /api/v1/media 응답 코드가 422 로 반환된다', 올린.status, 422);
    });
  } finally {
    for (const 번호 of 미디어들) await 미디어지우기(request, params.user1Password, 번호);
  }
});
