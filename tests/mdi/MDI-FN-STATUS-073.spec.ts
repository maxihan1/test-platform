import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 내계정 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-073',
  name: "visibility 없이 글 작성 시 글의 visibility 가 내 기본 공개 범위로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 기본범위 = '';
  let 글 = '';
  try {
    await test.step('내 기본 공개 범위 조회', async () => {
      const 나 = await 내계정(request, params.user1Password);
      const 원본 = (나.body.source ?? {}) as Record<string, unknown>;
      기본범위 = typeof 원본.privacy === 'string' ? 원본.privacy : '';
      await verify('내 기본 공개 범위가 조회된다', 기본범위 !== '', true, { blocker: true });
    });
    await test.step('visibility 없이 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('default') });
      글 = 만든.id;
      await verify('글의 visibility 가 내 기본 공개 범위로 반환된다', 만든.body.visibility, 기본범위);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
