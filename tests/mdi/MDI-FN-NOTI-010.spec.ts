import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, 인증머리 } from './helpers/api.helper.js';
import { 즐겨찾기알림만들기, type 알림재료 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-010',
  name: "두 번째 사용자 즐겨찾기로 생긴 알림을 POST /api/v1/notifications/{id}/dismiss 처리 후 조회 시 지운 알림 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 재료: 알림재료 = { 글번호: '', 알림번호: '', 묶음키: '' };
  try {
    await test.step("두 번째 사용자 즐겨찾기 알림 생성", async () => {
      재료 = await 즐겨찾기알림만들기(request, params.user1Password, params.user2Password);
      await verify('즐겨찾기 알림이 생성된다', 재료.알림번호 === '', false, { blocker: true });
    });
    await test.step("두 번째 사용자 즐겨찾기로 생긴 알림을 POST /api/v1/notifications/{id}/dismiss 처리 후 조회", async () => {
      await request.post(`/api/v1/notifications/${재료.알림번호}/dismiss`, { headers: 인증머리(params.user1Password) });
      const 응답 = await request.get(`/api/v1/notifications/${재료.알림번호}`, { headers: 인증머리(params.user1Password) });
      await verify("지운 알림 조회 응답 코드가 404 로 반환된다", 응답.status(), 404);
    });
  } finally {
    await 글지우기(request, params.user1Password, 재료.글번호);
  }
});
