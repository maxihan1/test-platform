import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 분뒤, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-121',
  name: "Moderator 토큰으로 GET /api/v1/admin/accounts · /api/v2/admin/accounts 호출 시 계정 관리 API 응답 코드가 모두 200 으로 반환된다",
  apiDoc: 1,
  precondition: ["Moderator 토큰 보유"],
  params: z.object({
    moderatorPassword: z.string().describe('Moderator 토큰').optional().meta({ secret: true, account: 'Moderator' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  await test.step("Moderator 토큰으로 GET /api/v1/admin/accounts · /api/v2/admin/accounts 호출", async () => {
    const headers = 인증머리(params.moderatorPassword);
    const 응답들 = [
      await request.get('/api/v1/admin/accounts?limit=1', { headers }),
      await request.get('/api/v2/admin/accounts?limit=1', { headers }),
    ];
    await verify("계정 관리 API 응답 코드가 모두 200 으로 반환된다", 응답들.map((응답) => 응답.status()).join(' · '), '200 · 200');
  });
  await test.step("Moderator 토큰으로 GET /api/v1/admin/reports 호출", async () => {
    const headers = 인증머리(params.moderatorPassword);
    const 응답들 = [
      await request.get('/api/v1/admin/reports?limit=1', { headers }),
    ];
    await verify("신고 관리 API 응답 코드가 200 으로 반환된다", 응답들.map((응답) => 응답.status()).join(' · '), '200');
  });
  await test.step("Moderator 토큰으로 GET /api/v1/admin/tags · /api/v1/admin/trends/tags · /statuses · /links 호출", async () => {
    const headers = 인증머리(params.moderatorPassword);
    const 응답들 = [
      await request.get('/api/v1/admin/tags?limit=1', { headers }),
      await request.get('/api/v1/admin/trends/tags?limit=1', { headers }),
      await request.get('/api/v1/admin/trends/statuses?limit=1', { headers }),
      await request.get('/api/v1/admin/trends/links?limit=1', { headers }),
    ];
    await verify("태그와 인기 항목 관리 API 응답 코드가 모두 200 으로 반환된다", 응답들.map((응답) => 응답.status()).join(' · '), '200 · 200 · 200 · 200');
  });
  await test.step("Moderator 토큰으로 POST /api/v1/admin/measures · /dimensions · /retention 호출", async () => {
    const headers = 인증머리(params.moderatorPassword);
    const 응답들 = [
      await request.post('/api/v1/admin/measures', { headers, data: { keys: ['new_users'], start_at: 분뒤(-7 * 24 * 60), end_at: 분뒤(0) } }),
      await request.post('/api/v1/admin/dimensions', { headers, data: { keys: ['languages'], start_at: 분뒤(-7 * 24 * 60), end_at: 분뒤(0) } }),
      await request.post('/api/v1/admin/retention', { headers, data: { start_at: 분뒤(-7 * 24 * 60), end_at: 분뒤(0), frequency: 'day' } }),
    ];
    await verify("통계 관리 API 응답 코드가 모두 200 으로 반환된다", 응답들.map((응답) => 응답.status()).join(' · '), '200 · 200 · 200');
  });
});
