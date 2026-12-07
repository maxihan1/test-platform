import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 예약글지우기, 분뒤, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-057',
  name: "내 예약 글 scheduled_at 을 이틀 뒤로 PUT /api/v1/scheduled_statuses/{id} 수정 시 예약 글의 scheduled_at 이 바꾼 시각으로 반환된다",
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
  const 이틀뒤 = new Date(Math.floor((Date.now() + 2 * 24 * 60 * 60_000) / 60_000) * 60_000).toISOString();
  try {
    await test.step('예약 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 원문, visibility: 'unlisted', scheduled_at: 분뒤(60 * 24 * 4) });
      예약 = 만든.id;
      await verify('준비 예약 글이 작성된다', 예약 !== '' && typeof 만든.body.scheduled_at === 'string', true, { blocker: true });
    });
    await test.step('내 예약 글 scheduled_at 을 이틀 뒤로 PUT /api/v1/scheduled_statuses/{id} 수정', async () => {
      const 응답 = await request.put(`/api/v1/scheduled_statuses/${예약}`, { headers: 인증머리(params.user1Password), data: { scheduled_at: 이틀뒤 } });
      const 몸 = (await 응답.json().catch(() => ({}))) as Record<string, unknown>;
      await verify('예약 글의 scheduled_at 이 바꾼 시각으로 반환된다', Date.parse(String(몸.scheduled_at)), Date.parse(이틀뒤));
    });
  } finally {
    await 예약글지우기(request, params.user1Password, 예약);
  }
});
