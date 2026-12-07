import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';
import { 인용취소, 글조회 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-063',
  name: "인용 허가를 취소한 뒤 인용 글 조회 시 인용 글의 quoted_status 가 null 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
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
    await test.step('인용 허가를 취소한 뒤 인용 글 조회', async () => {
      const 취소 = await 인용취소(request, params.user1Password, 글, 인용);
      await verify('인용 허가 취소 응답 코드가 200 으로 반환된다', 취소.status, 200, { blocker: true });
      const 조회 = await 글조회(request, params.user1Password, 인용);
      const 인용칸 = (조회.body.quote ?? {}) as Record<string, unknown>;
      await verify('인용 글의 quoted_status 가 null 로 반환된다', 인용칸.quoted_status === null, true);
    });
  } finally {
    await 글지우기(request, params.user2Password, 인용);
    await 글지우기(request, params.user1Password, 글);
  }
});
