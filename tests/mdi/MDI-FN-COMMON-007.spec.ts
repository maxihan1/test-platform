import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글쓰기, 글지우기 } from './helpers/api.helper.js';
import { 번호비교 } from './helpers/admin.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-007',
  name: "글 두 건을 차례로 작성 시 나중 글의 id 가 먼저 글의 id 보다 크게 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 먼저 = '';
  let 나중 = '';
  try {
    await test.step("글 두 건을 차례로 작성", async () => {
      먼저 = (await 글쓰기(request, params.user1Password, { status: 'qa-공통 순서 시험 1', visibility: 'private' })).id;
      나중 = (await 글쓰기(request, params.user1Password, { status: 'qa-공통 순서 시험 2', visibility: 'private' })).id;
      await verify('작성한 글 번호 두 개가 조회된다', [먼저, 나중].includes(''), false, { blocker: true });
      await verify("나중 글의 id 가 먼저 글의 id 보다 크게 반환된다", 번호비교(나중, 먼저) > 0, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 먼저);
    await 글지우기(request, params.user1Password, 나중);
  }
});
