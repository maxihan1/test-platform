import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';
import { 계정글목록 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-076',
  name: "볼 수 없는 yuna_locked 팔로워만 공개 글을 in_reply_to_id 로 글 작성 시 응답 코드가 404 로 반환된다",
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
  let 대상 = '';
  let 글 = '';
  try {
    await test.step('yuna_locked 팔로워만 공개 글 번호 조회', async () => {
      const 글들 = await 계정글목록(request, params.user2Password, 'yuna_locked');
      const 찾은 = 글들.find((g) => g.visibility === 'private');
      대상 = typeof 찾은?.id === 'string' ? 찾은.id : '';
      await verify('준비한 대상 번호가 조회된다', 대상 !== '', true, { blocker: true });
    });
    await test.step('볼 수 없는 yuna_locked 팔로워만 공개 글을 in_reply_to_id 로 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('reply'), in_reply_to_id: 대상, visibility: 'unlisted' });
      글 = 만든.id;
      await verify('응답 코드가 404 로 반환된다', 만든.status, 404);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
