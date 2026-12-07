import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, 인증머리 } from './helpers/api.helper.js';
import { 응답읽기, 알림요청만들기, 알림요청버리기, type 요청재료 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-035',
  name: "걸러진 알림 요청으로 GET /api/v1/notifications/requests/{id} 호출 시 요청의 id 가 요청한 번호로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    emptyPassword: z.string().describe('홈이 빈 계정 토큰').optional().meta({ secret: true, account: '홈이 빈 계정' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 요청: 요청재료 = { 글번호: '', 요청번호: '' };
  try {
    await test.step("걸러진 알림 요청 생성", async () => {
      요청 = await 알림요청만들기(request, params.user1Password, params.emptyPassword);
      await verify('걸러진 알림 요청이 생성된다', 요청.요청번호 === '', false, { blocker: true });
    });
    await test.step("걸러진 알림 요청으로 GET /api/v1/notifications/requests/{id} 호출", async () => {
      const 응답 = await request.get(`/api/v1/notifications/requests/${요청.요청번호}`, { headers: 인증머리(params.user1Password) });
      const 받은 = await 응답읽기(응답);
      await verify("요청의 id 가 요청한 번호로 반환된다", 받은.body.id, 요청.요청번호);
    });
  } finally {
    await 알림요청버리기(request, params.user1Password, 요청.요청번호);
    await 글지우기(request, params.emptyPassword, 요청.글번호);
  }
});
