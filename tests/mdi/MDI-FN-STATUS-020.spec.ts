import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-020',
  name: "두 번째 사용자가 인용한 내 글로 GET /api/v1/statuses/{id}/quotes 호출 시 인용한 글이 1건 이상 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 인용 = '';
  try {
    await test.step('준비 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('status'), visibility: 'unlisted' });
      글 = 만든.id;
      await verify('준비 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('두 번째 사용자가 내 글 인용', async () => {
      const 만든 = await 글쓰기(request, params.user2Password, { status: 고유이름('quote'), quoted_status_id: 글, visibility: 'unlisted' });
      인용 = 만든.id;
      await verify('두 번째 사용자의 인용 글이 작성된다', 인용 !== '', true, { blocker: true });
    });
    await test.step('두 번째 사용자가 인용한 내 글로 GET /api/v1/statuses/{id}/quotes 호출', async () => {
      const 응답 = await request.get(`/api/v1/statuses/${글}/quotes`, { headers: 인증머리(params.user1Password) });
      const 몸 = (await 응답.json().catch(() => null)) as unknown;
      await verify('인용한 글이 1건 이상 반환된다', Array.isArray(몸) && 몸.length >= 1, true);
    });
  } finally {
    await 글지우기(request, params.user2Password, 인용);
    await 글지우기(request, params.user1Password, 글);
  }
});
