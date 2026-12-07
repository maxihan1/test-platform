import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-047',
  name: "내 글로 POST /api/v1/statuses/{id}/translate 호출 시 응답 코드가 404 이고 error 가 \"Not Found\" 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  try {
    await test.step('준비 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('status'), visibility: 'unlisted' });
      글 = 만든.id;
      await verify('준비 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('내 글로 POST /api/v1/statuses/{id}/translate 호출', async () => {
      const 응답 = await request.post(`/api/v1/statuses/${글}/translate`, { headers: 인증머리(params.user1Password) });
      const 몸 = (await 응답.json().catch(() => ({}))) as Record<string, unknown>;
      const 코드 = await verify('번역 응답 코드가 404 로 반환된다', 응답.status(), 404);
      const 오류 = await verify('error 가 "Not Found" 로 반환된다', 몸.error, 'Not Found');
      await verify('응답 코드가 404 이고 error 가 "Not Found" 로 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
