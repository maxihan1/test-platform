import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-NOTI-060',
  name: "POST /api/v1/notifications/dismiss 호출 시 응답 코드가 404 이고 본문이 JSON 이 아닌 HTML 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("POST /api/v1/notifications/dismiss 호출", async () => {
    const 응답 = await request.post('/api/v1/notifications/dismiss', { headers: 인증머리(params.user1Password) });
    const 코드 = await verify('상태 코드가 404 로 반환된다', 응답.status(), 404);
    const 본문 = await 응답.text();
    const 제이슨아님 = await verify('본문이 JSON 으로 읽히지 않는다', (() => { try { JSON.parse(본문); return true; } catch { return false; } })(), false);
    const 화면 = await verify('본문이 HTML 문서로 반환된다', /<html[\s>]/i.test(본문), true);
    await verify("응답 코드가 404 이고 본문이 JSON 이 아닌 HTML 로 반환된다", 코드 && 제이슨아님 && 화면, true);
  });
});
