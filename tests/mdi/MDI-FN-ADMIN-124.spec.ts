import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내계정, 본문읽기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ADMIN-124',
  name: "Moderator 토큰으로 역할이 더 높은 관리자에 type=none 으로 POST /api/v1/admin/accounts/{id}/action 호출 시 역할이 더 높은 관리자 조치가 403 과 \"This action is not allowed\" 로 거절된다",
  apiDoc: 1,
  precondition: ["Moderator 토큰 보유", "admin 범위 없는 관리자 토큰 보유"],
  params: z.object({
    moderatorPassword: z.string().describe('Moderator 토큰').optional().meta({ secret: true, account: 'Moderator' }),
    adminNoScopePassword: z.string().describe('admin 범위 없는 관리자 토큰').optional().meta({ secret: true, account: 'admin 범위 없는 관리자 토큰' }),
  }),
  expected: null,
  techniques: ['경계값 분석', '동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 관리자 = '';
  let 중재자 = '';
  await test.step('관리자 · Moderator 계정 번호 조회', async () => {
    관리자 = (await 내계정(request, params.adminNoScopePassword)).id;
    중재자 = (await 내계정(request, params.moderatorPassword)).id;
    await verify('두 계정 번호가 서로 다르게 조회된다', 관리자 !== '' && 중재자 !== '' && 관리자 !== 중재자, true, { blocker: true });
  });
  await test.step("Moderator 토큰으로 역할이 더 높은 관리자에 type=none 으로 POST /api/v1/admin/accounts/{id}/action 호출", async () => {
    const 응답 = await request.post(`/api/v1/admin/accounts/${관리자}/action`, { headers: 인증머리(params.moderatorPassword), data: { type: 'none', send_email_notification: false } });
    const 코드 = await verify('조치 응답 코드가 403 으로 반환된다', 응답.status(), 403);
    const 오류 = await verify('조치 응답의 error 가 "This action is not allowed" 로 반환된다', (await 본문읽기(응답)).error, 'This action is not allowed');
    await verify("역할이 더 높은 관리자 조치가 403 과 \"This action is not allowed\" 로 거절된다", 코드 && 오류, true);
  });
  await test.step("Moderator 토큰으로 역할이 같은 자기 계정에 type=none 으로 POST /api/v1/admin/accounts/{id}/action 호출", async () => {
    const 응답 = await request.post(`/api/v1/admin/accounts/${중재자}/action`, { headers: 인증머리(params.moderatorPassword), data: { type: 'none', send_email_notification: false } });
    const 코드 = await verify('조치 응답 코드가 403 으로 반환된다', 응답.status(), 403);
    const 오류 = await verify('조치 응답의 error 가 "This action is not allowed" 로 반환된다', (await 본문읽기(응답)).error, 'This action is not allowed');
    await verify("역할이 같은 계정 조치가 403 과 \"This action is not allowed\" 로 거절된다", 코드 && 오류, true);
  });
});
