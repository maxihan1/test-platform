import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';
import { 글동작 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-040',
  name: "알림을 끈 내 글에 POST /api/v1/statuses/{id}/unmute 호출 시 글의 muted 가 false 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  try {
    await test.step('준비 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('status'), visibility: 'unlisted' });
      글 = 만든.id;
      await verify('준비 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('내 글 알림 끄기', async () => {
      const 준비 = await 글동작(request, params.user1Password, 글, 'mute');
      await verify('준비 글의 muted 가 true 로 반환된다', 준비.body.muted, true, { blocker: true });
    });
    await test.step('알림을 끈 내 글에 POST /api/v1/statuses/{id}/unmute 호출', async () => {
      const 동작 = await 글동작(request, params.user1Password, 글, 'unmute');
      await verify('글의 muted 가 false 로 반환된다', 동작.body.muted, false);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
