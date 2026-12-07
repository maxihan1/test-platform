import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, 내계정, 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기, 즐겨찾기알림만들기, type 알림재료 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-016',
  name: "두 번째 사용자 즐겨찾기로 생긴 알림 묶음으로 GET /api/v2/notifications/{group_key}/accounts 호출 시 묶음 계정에 두 번째 사용자가 반환된다",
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
  let 둘째번호 = '';
  try {
    await test.step("두 번째 사용자 즐겨찾기 알림 묶음 생성", async () => {
      둘째번호 = (await 내계정(request, params.user2Password)).id;
      재료 = await 즐겨찾기알림만들기(request, params.user1Password, params.user2Password);
      await verify('즐겨찾기 알림 묶음이 생성된다', 재료.묶음키 === '' || 둘째번호 === '', false, { blocker: true });
    });
    await test.step("두 번째 사용자 즐겨찾기로 생긴 알림 묶음으로 GET /api/v2/notifications/{group_key}/accounts 호출", async () => {
      const 응답 = await request.get(`/api/v2/notifications/${encodeURIComponent(재료.묶음키)}/accounts`, { headers: 인증머리(params.user1Password) });
      const 계정들 = 줄목록((await 응답읽기(응답)).body).map((a) => a.id);
      await verify("묶음 계정에 두 번째 사용자가 반환된다", 계정들.includes(둘째번호), true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 재료.글번호);
  }
});
