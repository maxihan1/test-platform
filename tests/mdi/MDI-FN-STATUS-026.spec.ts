import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정글목록, 글동작 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-026',
  name: "hana_photo 공개 글에 POST /api/v1/statuses/{id}/reblog 호출 시 부스트 글의 reblog 에 원래 글이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  await test.step('hana_photo 공개 글 번호 조회', async () => {
    const 글들 = await 계정글목록(request, params.user1Password, 'hana_photo');
    const 후보 = 글들.filter((g) => g.visibility === 'public' && g.reblog === null && g.reblogged === false);
    const 찾은 = 후보[0];
    글 = typeof 찾은?.id === 'string' ? 찾은.id : '';
    await verify('준비한 대상 번호가 조회된다', 글 !== '', true, { blocker: true });
  });
  try {
    await test.step('hana_photo 공개 글에 POST /api/v1/statuses/{id}/reblog 호출', async () => {
      const 동작 = await 글동작(request, params.user1Password, 글, 'reblog');
      const 원래 = 동작.body.reblog as Record<string, unknown> | null | undefined;
      await verify('부스트 글의 reblog 에 원래 글이 반환된다', 원래?.id, 글);
    });
  } finally {
    await 글동작(request, params.user1Password, 글, 'unreblog');
  }
});
