import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 예약글지우기, 분뒤, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-059',
  name: "내 예약 글을 DELETE /api/v1/scheduled_statuses/{id} 로 취소 후 조회 시 취소한 예약 글 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 예약 = '';
  const 원문 = 고유이름('scheduled');
  try {
    await test.step('예약 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 원문, visibility: 'unlisted', scheduled_at: 분뒤(60 * 24 * 5) });
      예약 = 만든.id;
      await verify('준비 예약 글이 작성된다', 예약 !== '' && typeof 만든.body.scheduled_at === 'string', true, { blocker: true });
    });
    await test.step('내 예약 글을 DELETE /api/v1/scheduled_statuses/{id} 로 취소 후 조회', async () => {
      const 취소 = await request.delete(`/api/v1/scheduled_statuses/${예약}`, { headers: 인증머리(params.user1Password) });
      await verify('예약 취소 응답 코드가 200 으로 반환된다', 취소.status(), 200, { blocker: true });
      const 번호 = 예약;
      예약 = '';
      const 조회 = await request.get(`/api/v1/scheduled_statuses/${번호}`, { headers: 인증머리(params.user1Password) });
      await verify('취소한 예약 글 조회 응답 코드가 404 로 반환된다', 조회.status(), 404);
    });
  } finally {
    await 예약글지우기(request, params.user1Password, 예약);
  }
});
