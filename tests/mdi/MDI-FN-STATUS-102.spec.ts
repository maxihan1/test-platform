import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 예약글지우기, 분뒤 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-102',
  name: "scheduled_at 을 하루 뒤로 담아 글 작성 시 응답에 scheduled_at 이 있는 예약 글이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 예약 = '';
  try {
    await test.step('scheduled_at 을 하루 뒤로 담아 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('scheduled'), visibility: 'unlisted', scheduled_at: 분뒤(60 * 24 * 6) });
      예약 = 만든.id;
      await verify('응답에 scheduled_at 이 있는 예약 글이 반환된다', 예약 !== '' && typeof 만든.body.scheduled_at === 'string', true);
    });
  } finally {
    await 예약글지우기(request, params.user1Password, 예약);
  }
});
