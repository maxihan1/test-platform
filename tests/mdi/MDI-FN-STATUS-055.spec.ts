import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 예약글지우기, 분뒤, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-055',
  name: "내 예약 글로 GET /api/v1/scheduled_statuses/{id} 호출 시 예약 글의 params.text 가 쓴 글로 반환된다",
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
      const 만든 = await 글쓰기(request, params.user1Password, { status: 원문, visibility: 'unlisted', scheduled_at: 분뒤(60 * 24 * 3) });
      예약 = 만든.id;
      await verify('준비 예약 글이 작성된다', 예약 !== '' && typeof 만든.body.scheduled_at === 'string', true, { blocker: true });
    });
    await test.step('내 예약 글로 GET /api/v1/scheduled_statuses/{id} 호출', async () => {
      const 응답 = await request.get(`/api/v1/scheduled_statuses/${예약}`, { headers: 인증머리(params.user1Password) });
      const 몸 = (await 응답.json().catch(() => ({}))) as Record<string, unknown>;
      const 내용 = (몸.params ?? {}) as Record<string, unknown>;
      await verify('예약 글의 params.text 가 쓴 글로 반환된다', 내용.text, 원문);
    });
  } finally {
    await 예약글지우기(request, params.user1Password, 예약);
  }
});
