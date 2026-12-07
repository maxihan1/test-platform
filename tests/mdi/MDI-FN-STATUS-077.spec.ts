import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 내계정 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-077',
  name: "quote_approval_policy 없이 글 작성 시 글의 quote_approval 이 source.quote_policy 기본값대로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 기대자동 = '';
  let 글 = '';
  try {
    await test.step('내 source.quote_policy 조회', async () => {
      const 나 = await 내계정(request, params.user1Password);
      const 원본 = (나.body.source ?? {}) as Record<string, unknown>;
      const 정책 = typeof 원본.quote_policy === 'string' ? 원본.quote_policy : '';
      await verify('내 source.quote_policy 가 조회된다', ['public', 'followers', 'nobody'].includes(정책), true, { blocker: true });
      기대자동 = 정책 === 'nobody' ? '' : 정책;
    });
    await test.step('quote_approval_policy 없이 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('quotepolicy'), visibility: 'unlisted' });
      글 = 만든.id;
      const 범위 = (만든.body.quote_approval ?? {}) as Record<string, unknown>;
      const 자동 = Array.isArray(범위.automatic) ? 범위.automatic.join(',') : '없음';
      await verify('글의 quote_approval 이 source.quote_policy 기본값대로 반환된다', 자동, 기대자동);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
