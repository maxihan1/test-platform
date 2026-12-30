import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-122',
  name: "Moderator 토큰으로 GET /api/v1/admin/domain_blocks 호출 시 도메인 차단 응답 코드가 403 이고 error 가 \"This action is not allowed\" 로 반환된다",
  apiDoc: 1,
  precondition: ["Moderator 토큰 보유"],
  params: z.object({
    moderatorPassword: z.string().describe('Moderator 토큰').optional().meta({ secret: true, account: 'Moderator' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  await test.step("Moderator 토큰으로 GET /api/v1/admin/domain_blocks 호출", async () => {
    const 응답 = await request.get('/api/v1/admin/domain_blocks', { headers: 인증머리(params.moderatorPassword) });
    const 코드 = await verify('domain_blocks 응답 코드가 403 으로 반환된다', 응답.status(), 403);
    const 오류 = await verify('domain_blocks 응답의 error 가 "This action is not allowed" 로 반환된다', (await 본문읽기(응답)).error, 'This action is not allowed');
    await verify("도메인 차단 응답 코드가 403 이고 error 가 \"This action is not allowed\" 로 반환된다", 코드 && 오류, true);
  });
  await test.step("Moderator 토큰으로 GET /api/v1/admin/domain_allows 호출", async () => {
    const 응답 = await request.get('/api/v1/admin/domain_allows', { headers: 인증머리(params.moderatorPassword) });
    const 코드 = await verify('domain_allows 응답 코드가 403 으로 반환된다', 응답.status(), 403);
    const 오류 = await verify('domain_allows 응답의 error 가 "This action is not allowed" 로 반환된다', (await 본문읽기(응답)).error, 'This action is not allowed');
    await verify("도메인 허용 응답 코드가 403 이고 error 가 \"This action is not allowed\" 로 반환된다", 코드 && 오류, true);
  });
  await test.step("Moderator 토큰으로 GET /api/v1/admin/email_domain_blocks 호출", async () => {
    const 응답 = await request.get('/api/v1/admin/email_domain_blocks', { headers: 인증머리(params.moderatorPassword) });
    const 코드 = await verify('email_domain_blocks 응답 코드가 403 으로 반환된다', 응답.status(), 403);
    const 오류 = await verify('email_domain_blocks 응답의 error 가 "This action is not allowed" 로 반환된다', (await 본문읽기(응답)).error, 'This action is not allowed');
    await verify("이메일 도메인 차단 응답 코드가 403 이고 error 가 \"This action is not allowed\" 로 반환된다", 코드 && 오류, true);
  });
  await test.step("Moderator 토큰으로 GET /api/v1/admin/ip_blocks 호출", async () => {
    const 응답 = await request.get('/api/v1/admin/ip_blocks', { headers: 인증머리(params.moderatorPassword) });
    const 코드 = await verify('ip_blocks 응답 코드가 403 으로 반환된다', 응답.status(), 403);
    const 오류 = await verify('ip_blocks 응답의 error 가 "This action is not allowed" 로 반환된다', (await 본문읽기(응답)).error, 'This action is not allowed');
    await verify("IP 차단 응답 코드가 403 이고 error 가 \"This action is not allowed\" 로 반환된다", 코드 && 오류, true);
  });
  await test.step("Moderator 토큰으로 GET /api/v1/admin/canonical_email_blocks 호출", async () => {
    const 응답 = await request.get('/api/v1/admin/canonical_email_blocks', { headers: 인증머리(params.moderatorPassword) });
    const 코드 = await verify('canonical_email_blocks 응답 코드가 403 으로 반환된다', 응답.status(), 403);
    const 오류 = await verify('canonical_email_blocks 응답의 error 가 "This action is not allowed" 로 반환된다', (await 본문읽기(응답)).error, 'This action is not allowed');
    await verify("정규화 이메일 차단 응답 코드가 403 이고 error 가 \"This action is not allowed\" 로 반환된다", 코드 && 오류, true);
  });
});
