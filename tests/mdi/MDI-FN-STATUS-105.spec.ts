import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 예약글지우기, 분뒤, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-105',
  name: "내 예약 글을 scheduled_at 1분 뒤로 PUT /api/v1/scheduled_statuses/{id} 수정 시 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 예약 = '';
  try {
    await test.step('예약 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('scheduled'), visibility: 'unlisted', scheduled_at: 분뒤(60 * 24 * 7) });
      예약 = 만든.id;
      await verify('준비 예약 글이 작성된다', 예약 !== '' && typeof 만든.body.scheduled_at === 'string', true, { blocker: true });
    });
    await test.step('내 예약 글을 scheduled_at 1분 뒤로 PUT /api/v1/scheduled_statuses/{id} 수정', async () => {
      const 응답 = await request.put(`/api/v1/scheduled_statuses/${예약}`, { headers: 인증머리(params.user1Password), data: { scheduled_at: 분뒤(1) } });
      await verify('응답 코드가 422 로 반환된다', 응답.status(), 422);
    });
  } finally {
    await 예약글지우기(request, params.user1Password, 예약);
  }
});
