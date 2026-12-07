import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';
import { 글동작 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-111',
  name: "내 부스트 글 고정 시 응답 코드가 422 이고 error 에 \"부스트는 고정될 수 없습니다\" 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 부스트 = '';
  try {
    await test.step('준비 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('status'), visibility: 'unlisted' });
      글 = 만든.id;
      await verify('준비 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('내 글 부스트', async () => {
      const 동작 = await 글동작(request, params.user1Password, 글, 'reblog');
      부스트 = typeof 동작.body.id === 'string' ? 동작.body.id : '';
      await verify('내 부스트 글이 작성된다', 부스트 !== '', true, { blocker: true });
    });
    await test.step('내 부스트 글 고정', async () => {
      const 만든 = await 글동작(request, params.user1Password, 부스트, 'pin');
      const 코드 = await verify('고정 응답 코드가 422 로 반환된다', 만든.status, 422);
      const 오류 = await verify('error 에 "부스트는 고정될 수 없습니다" 가 반환된다', String(만든.body.error ?? '').includes('부스트는 고정될 수 없습니다'), true);
      await verify('응답 코드가 422 이고 error 에 "부스트는 고정될 수 없습니다" 가 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
