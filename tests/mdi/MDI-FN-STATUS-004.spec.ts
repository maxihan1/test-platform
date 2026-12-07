import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정글목록, 글조회 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-004',
  name: "두 번째 사용자 토큰으로 yuna_locked 팔로워만 공개 글 GET /api/v1/statuses/{id} 호출 시 글의 visibility 가 private 으로 반환된다",
  apiDoc: 1,
  precondition: ["두 번째 사용자 토큰 보유"],
  params: z.object({
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  await test.step('yuna_locked 팔로워만 공개 글 번호 조회', async () => {
    const 글들 = await 계정글목록(request, params.user2Password, 'yuna_locked');
    const 찾은 = 글들.find((g) => g.visibility === 'private');
    글 = typeof 찾은?.id === 'string' ? 찾은.id : '';
    await verify('준비한 대상 번호가 조회된다', 글 !== '', true, { blocker: true });
  });
  await test.step('두 번째 사용자 토큰으로 yuna_locked 팔로워만 공개 글 GET /api/v1/statuses/{id} 호출', async () => {
    const 조회 = await 글조회(request, params.user2Password, 글);
    await verify('글의 visibility 가 private 으로 반환된다', 조회.body.visibility, 'private');
  });
});
