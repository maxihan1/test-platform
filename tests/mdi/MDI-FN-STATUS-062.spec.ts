import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-062',
  name: "두 번째 사용자가 일반 회원의 공개 글을 인용 시 인용 글의 quote.state 가 accepted 이고 quoted_status 가 반환된다",
  apiDoc: 1,
  precondition: ["두 번째 사용자 토큰 보유"],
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
    await test.step('일반 회원 공개 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('status'), visibility: 'public' });
      글 = 만든.id;
      await verify('일반 회원의 공개 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('두 번째 사용자가 일반 회원의 공개 글을 인용', async () => {
      const 만든 = await 글쓰기(request, params.user2Password, { status: 고유이름('quote'), quoted_status_id: 글, visibility: 'unlisted' });
      인용 = 만든.id;
      const 인용칸 = (만든.body.quote ?? {}) as Record<string, unknown>;
      const 상태 = await verify('인용 글의 quote.state 가 accepted 로 반환된다', 인용칸.state, 'accepted');
      const 원글 = (인용칸.quoted_status ?? null) as Record<string, unknown> | null;
      const 있음 = await verify('인용 글의 quoted_status 가 반환된다', 원글?.id === 글, true);
      await verify('인용 글의 quote.state 가 accepted 이고 quoted_status 가 반환된다', 상태 && 있음, true);
    });
  } finally {
    await 글지우기(request, params.user2Password, 인용);
    await 글지우기(request, params.user1Password, 글);
  }
});
