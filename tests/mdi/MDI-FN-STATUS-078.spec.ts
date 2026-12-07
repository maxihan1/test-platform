import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-078',
  name: "visibility=private 와 quote_approval_policy=public 으로 글 작성 시 글의 인용 허용 범위가 nobody 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 직접글 = '';
  try {
    await test.step('visibility=private 와 quote_approval_policy=public 으로 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('private'), visibility: 'private', quote_approval_policy: 'public' });
      글 = 만든.id;
      const 범위 = (만든.body.quote_approval ?? {}) as Record<string, unknown>;
      const 자동 = await verify('quote_approval 의 automatic 이 빈 목록으로 반환된다', Array.isArray(범위.automatic) ? 범위.automatic.join(',') : '없음', '');
      const 수동 = await verify('quote_approval 의 manual 이 빈 목록으로 반환된다', Array.isArray(범위.manual) ? 범위.manual.join(',') : '없음', '');
      await verify('글의 인용 허용 범위가 nobody 로 반환된다', 자동 && 수동, true);
    });
    await test.step('visibility=direct 와 quote_approval_policy=public 으로 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('direct'), visibility: 'direct', quote_approval_policy: 'public' });
      직접글 = 만든.id;
      const 범위 = (만든.body.quote_approval ?? {}) as Record<string, unknown>;
      const 자동 = await verify('direct 글 quote_approval 의 automatic 이 빈 목록으로 반환된다', Array.isArray(범위.automatic) ? 범위.automatic.join(',') : '없음', '');
      const 수동 = await verify('direct 글 quote_approval 의 manual 이 빈 목록으로 반환된다', Array.isArray(범위.manual) ? 범위.manual.join(',') : '없음', '');
      await verify('direct 글의 인용 허용 범위가 nobody 로 반환된다', 자동 && 수동, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
    await 글지우기(request, params.user1Password, 직접글);
  }
});
