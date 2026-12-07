import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 미디어지우기 } from './helpers/api.helper.js';
import { 파일올리기, 시험동영상 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-086',
  name: "처리 중인 동영상을 바로 첨부해 글 작성 시 응답 코드가 422 이고 error 에 \"처리가 끝나지 않은 파일은 첨부할 수 없습니다.\" 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 동영상 = '';
  try {
    await test.step('동영상 업로드', async () => {
      const 올린 = await 파일올리기(request, params.user1Password, 시험동영상('4K'));
      동영상 = 올린.id;
      await verify('동영상 업로드 응답 코드가 202 로 반환된다', 올린.status, 202, { blocker: true });
    });
    await test.step('처리 중인 동영상을 바로 첨부해 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('media'), media_ids: [동영상], visibility: 'unlisted' });
      글 = 만든.id;
      const 코드 = await verify('글 작성 응답 코드가 422 로 반환된다', 만든.status, 422);
      const 오류 = await verify('error 에 "처리가 끝나지 않은 파일은 첨부할 수 없습니다." 가 반환된다', String(만든.body.error ?? '').includes('처리가 끝나지 않은 파일은 첨부할 수 없습니다.'), true);
      await verify('응답 코드가 422 이고 error 에 "처리가 끝나지 않은 파일은 첨부할 수 없습니다." 가 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
    if (글 === '') await 미디어지우기(request, params.user1Password, 동영상);
  }
});
