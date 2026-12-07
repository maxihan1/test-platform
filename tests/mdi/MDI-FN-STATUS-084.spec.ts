import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 그림올리기, 미디어지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-084',
  name: "media_ids[] 5개로 글 작성 시 응답 코드가 422 이고 error 에 \"최대 4개까지 첨부할 수 있습니다\" 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    첨부수: z.number().int().describe('첨부할 미디어 수 — 5~8개').default(5),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  const 미디어들: string[] = [];
  try {
    await test.step('첨부할 미디어 업로드', async () => {
      for (let 차례 = 0; 차례 < params.첨부수; 차례 += 1) {
        const 올린 = await 그림올리기(request, params.user1Password);
        if (올린.id !== '') 미디어들.push(올린.id);
      }
      await verify('준비 미디어 수가 입력값과 일치한다', 미디어들.length, params.첨부수, { blocker: true });
    });
    await test.step('media_ids[] 5개로 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('media'), media_ids: 미디어들, visibility: 'unlisted' });
      글 = 만든.id;
      const 코드 = await verify('글 작성 응답 코드가 422 로 반환된다', 만든.status, 422);
      const 오류 = await verify('error 에 "최대 4개까지 첨부할 수 있습니다" 가 반환된다', String(만든.body.error ?? '').includes('최대 4개까지 첨부할 수 있습니다'), true);
      await verify('응답 코드가 422 이고 error 에 "최대 4개까지 첨부할 수 있습니다" 가 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
    if (글 === '') for (const 번호 of 미디어들) await 미디어지우기(request, params.user1Password, 번호);
  }
});
