import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-040',
  name: "이미 만들어진 2026 결산에 POST /api/v1/annual_reports/{year}/generate 호출 시 응답이 200 과 {} 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  await test.step('2026 결산 조회', async () => {
    const 응답 = await request.get('/api/v1/annual_reports/2026', { headers: 인증머리(토큰) });
    await verify('2026 결산이 조회된다', 응답.status(), 200, { blocker: true });
  });
  await test.step("이미 만들어진 2026 결산에 POST /api/v1/annual_reports/{year}/generate 호출", async () => {
    const 응답 = await request.post('/api/v1/annual_reports/2026/generate', { headers: 인증머리(토큰) });
    const 코드 = await verify('결산 만들기 응답 코드가 200 으로 반환된다', 응답.status(), 200);
    const 본문 = await verify('결산 만들기 응답 본문이 {} 로 반환된다', (await 응답.text()).trim(), '{}');
    await verify("응답이 200 과 {} 로 반환된다", 코드 && 본문, true);
  });
});
