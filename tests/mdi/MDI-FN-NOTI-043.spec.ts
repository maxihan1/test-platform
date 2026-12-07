import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, 인증머리 } from './helpers/api.helper.js';
import { 알림정책바꾸기, 알림정책조회, 알림요청만들기, 알림요청버리기, type 요청재료 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-043',
  name: "걸러진 알림 요청을 id[] 로 POST /api/v1/notifications/requests/accept 처리 후 요청 조회 시 수락한 요청 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  held: '보류 — 한 번 쓰고 버릴 보낸 사람 계정',
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 요청: 요청재료 = { 글번호: '', 요청번호: '' };
  let 원래값: unknown;
  try {
    await test.step("걸러진 알림 요청 생성", async () => {
      const 원래 = await 알림정책조회(request, params.user1Password);
      원래값 = 원래.body.for_not_followers;
      await 알림정책바꾸기(request, params.user1Password, { for_not_followers: 'filter' });
      요청 = await 알림요청만들기(request, params.user1Password, params.user2Password);
      if (typeof 원래값 === 'string') await 알림정책바꾸기(request, params.user1Password, { for_not_followers: 원래값 });
      원래값 = undefined;
      await verify('걸러진 알림 요청이 생성된다', 요청.요청번호 === '', false, { blocker: true });
    });
    await test.step("걸러진 알림 요청을 id[] 로 POST /api/v1/notifications/requests/accept 처리 후 요청 조회", async () => {
      await request.post('/api/v1/notifications/requests/accept', { headers: 인증머리(params.user1Password), data: { id: [요청.요청번호] } });
      const 응답 = await request.get(`/api/v1/notifications/requests/${요청.요청번호}`, { headers: 인증머리(params.user1Password) });
      await verify("수락한 요청 조회 응답 코드가 404 로 반환된다", 응답.status(), 404);
    });
  } finally {
    if (typeof 원래값 === 'string') await 알림정책바꾸기(request, params.user1Password, { for_not_followers: 원래값 });
    await 알림요청버리기(request, params.user1Password, 요청.요청번호);
    await 글지우기(request, params.user2Password, 요청.글번호);
  }
});
