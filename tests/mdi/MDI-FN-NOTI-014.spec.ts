import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기, 즐겨찾기알림만들기, type 알림재료 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-014',
  name: "두 번째 사용자 즐겨찾기로 생긴 알림 묶음으로 GET /api/v2/notifications/{group_key} 호출 시 응답 묶음의 group_key 가 요청한 값으로 반환된다",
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
    await test.step("두 번째 사용자 즐겨찾기 알림 묶음 생성", async () => {
      재료 = await 즐겨찾기알림만들기(request, params.user1Password, params.user2Password);
      await verify('즐겨찾기 알림 묶음이 생성된다', 재료.묶음키 === '', false, { blocker: true });
    });
    await test.step("두 번째 사용자 즐겨찾기로 생긴 알림 묶음으로 GET /api/v2/notifications/{group_key} 호출", async () => {
      const 응답 = await request.get(`/api/v2/notifications/${encodeURIComponent(재료.묶음키)}`, { headers: 인증머리(params.user1Password) });
      const 받은 = await 응답읽기(응답);
      const 묶음 = 줄목록({ items: 받은.body.notification_groups })[0];
      await verify("응답 묶음의 group_key 가 요청한 값으로 반환된다", 묶음?.group_key, 재료.묶음키);
    });
  } finally {
    await 글지우기(request, params.user1Password, 재료.글번호);
  }
});
