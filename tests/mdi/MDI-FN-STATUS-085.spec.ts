import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 그림올리기, 미디어지우기, 미디어처리될때까지 } from './helpers/api.helper.js';
import { 파일올리기, 시험동영상 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-085',
  name: "사진과 동영상 미디어를 함께 첨부해 글 작성 시 응답 코드가 422 이고 error 에 \"이미 사진이 첨부된 게시물엔 동영상을 첨부할 수 없습니다.\" 가 반환된다",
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
  let 사진 = '';
  let 동영상 = '';
  try {
    await test.step('사진과 동영상 업로드', async () => {
      사진 = (await 그림올리기(request, params.user1Password)).id;
      동영상 = (await 파일올리기(request, params.user1Password, 시험동영상('소리있는'))).id;
      await verify('준비 사진과 동영상이 업로드된다', 사진 !== '' && 동영상 !== '', true, { blocker: true });
      await verify('준비 동영상 처리가 완료된다', await 미디어처리될때까지(request, params.user1Password, 동영상), 200, { blocker: true });
    });
    await test.step('사진과 동영상 미디어를 함께 첨부해 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('media'), media_ids: [사진, 동영상], visibility: 'unlisted' });
      글 = 만든.id;
      const 코드 = await verify('글 작성 응답 코드가 422 로 반환된다', 만든.status, 422);
      const 오류 = await verify('error 에 "이미 사진이 첨부된 게시물엔 동영상을 첨부할 수 없습니다." 가 반환된다', String(만든.body.error ?? '').includes('이미 사진이 첨부된 게시물엔 동영상을 첨부할 수 없습니다.'), true);
      await verify('응답 코드가 422 이고 error 에 "이미 사진이 첨부된 게시물엔 동영상을 첨부할 수 없습니다." 가 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
    if (글 === '') {
      await 미디어지우기(request, params.user1Password, 사진);
      await 미디어지우기(request, params.user1Password, 동영상);
    }
  }
});
