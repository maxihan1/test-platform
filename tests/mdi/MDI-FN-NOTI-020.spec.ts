import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, 인증머리 } from './helpers/api.helper.js';
import { 응답읽기, 즐겨찾기알림만들기, type 알림재료 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-020',
  name: "홈이 빈 계정 토큰으로 POST /api/v2/notifications/clear 호출 후 알림 조회 시 알림 묶음 목록이 빈 배열로 반환된다",
  apiDoc: 1,
  precondition: ["홈이 빈 계정 토큰 보유"],
  params: z.object({
    emptyPassword: z.string().describe('홈이 빈 계정 토큰').optional().meta({ secret: true, account: '홈이 빈 계정' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.emptyPassword);
  let 재료: 알림재료 = { 글번호: '', 알림번호: '', 묶음키: '' };
  try {
    await test.step("홈이 빈 계정 즐겨찾기 알림 생성", async () => {
      재료 = await 즐겨찾기알림만들기(request, params.emptyPassword, params.user2Password);
      await verify('홈이 빈 계정 알림 목록에 즐겨찾기 알림이 생성된다', 재료.알림번호 === '', false, { blocker: true });
    });
    await test.step("홈이 빈 계정 토큰으로 POST /api/v2/notifications/clear 호출 후 알림 조회", async () => {
      const 지움 = await request.post('/api/v2/notifications/clear', { headers: 머리 });
      await verify('알림 지우기 요청의 상태 코드가 200 으로 반환된다', 지움.status(), 200);
      const 받은 = await 응답읽기(await request.get('/api/v2/notifications', { headers: 머리 }));
      await verify("알림 묶음 목록이 빈 배열로 반환된다", JSON.stringify(받은.body.notification_groups), '[]');
    });
  } finally {
    await 글지우기(request, params.emptyPassword, 재료.글번호);
  }
});
