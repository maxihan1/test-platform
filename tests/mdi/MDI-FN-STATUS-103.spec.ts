import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 예약글지우기, 분뒤 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-103',
  name: "scheduled_at 을 5분 뒤로 담아 글 작성 시 응답 코드가 422 이고 error 에 \"미래의 날짜여야 합니다\" 가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    예약분: z.number().int().describe('지금부터 예약 시각까지 분 — 1~5분').default(5),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  let 예약 = '';
  try {
    await test.step('scheduled_at 을 5분 뒤로 담아 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('scheduled'), visibility: 'unlisted', scheduled_at: 분뒤(params.예약분) });
      예약 = 만든.id;
      const 코드 = await verify('글 작성 응답 코드가 422 로 반환된다', 만든.status, 422);
      const 오류 = await verify('error 에 "미래의 날짜여야 합니다" 가 반환된다', String(만든.body.error ?? '').includes('미래의 날짜여야 합니다'), true);
      await verify('응답 코드가 422 이고 error 에 "미래의 날짜여야 합니다" 가 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 예약글지우기(request, params.user1Password, 예약);
  }
});
