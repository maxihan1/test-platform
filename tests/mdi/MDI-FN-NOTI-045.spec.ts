import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, 인증머리 } from './helpers/api.helper.js';
import { 알림요청만들기, 알림요청버리기, type 요청재료 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-045',
  name: "걸러진 알림 요청을 id[] 로 POST /api/v1/notifications/requests/dismiss 처리 후 요청 조회 시 버린 요청 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    blockedPassword: z.string().describe('컬렉션 주인에게 차단당한 계정 토큰').optional().meta({ secret: true, account: '컬렉션 주인에게 차단당한 계정' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 요청: 요청재료 = { 글번호: '', 요청번호: '' };
  try {
    await test.step("걸러진 알림 요청 생성", async () => {
      요청 = await 알림요청만들기(request, params.user1Password, params.blockedPassword);
      await verify('걸러진 알림 요청이 생성된다', 요청.요청번호 === '', false, { blocker: true });
    });
    await test.step("걸러진 알림 요청을 id[] 로 POST /api/v1/notifications/requests/dismiss 처리 후 요청 조회", async () => {
      await request.post('/api/v1/notifications/requests/dismiss', { headers: 인증머리(params.user1Password), data: { id: [요청.요청번호] } });
      const 응답 = await request.get(`/api/v1/notifications/requests/${요청.요청번호}`, { headers: 인증머리(params.user1Password) });
      await verify("버린 요청 조회 응답 코드가 404 로 반환된다", 응답.status(), 404);
    });
  } finally {
    await 알림요청버리기(request, params.user1Password, 요청.요청번호);
    await 글지우기(request, params.blockedPassword, 요청.글번호);
  }
});
