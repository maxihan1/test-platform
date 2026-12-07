import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-002',
  name: "types[]=follow 로 GET /api/v1/notifications 호출 시 모든 알림의 type 이 follow 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("필터 없는 알림 목록 조회", async () => {
    const 전체 = 줄목록((await 응답읽기(await request.get('/api/v1/notifications', { headers: 인증머리(params.user1Password) }))).body);
    await verify('필터 없는 목록에 follow 가 아닌 알림이 1건 이상 있다', 전체.some((n) => n.type !== 'follow'), true, { blocker: true });
  });
  await test.step("types[]=follow 로 GET /api/v1/notifications 호출", async () => {
    const 응답 = await request.get('/api/v1/notifications?types[]=follow', { headers: 인증머리(params.user1Password) });
    const 받은 = await 응답읽기(응답);
    const 알림들 = 줄목록(받은.body);
    const 있다 = await verify('follow 알림이 1건 이상 반환된다', 알림들.length >= 1, true);
    const 벗어난 = 알림들.map((n) => String(n.type)).filter((t) => t !== 'follow');
    const 맞다 = await verify('follow 가 아닌 type 이 0건 반환된다', 벗어난.join(', '), '');
    await verify("모든 알림의 type 이 follow 로 반환된다", 있다 && 맞다, true);
  });
});
