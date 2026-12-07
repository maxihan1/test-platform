import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리 } from './helpers/api.helper.js';
import { 공지목록 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ANNC-003',
  name: "게시 중인 공지에 POST /api/v1/announcements/{id}/dismiss 호출 시 공지의 read 가 true 로 반환된다",
  held: '보류 — 읽지 않은 게시 중인 공지(읽음 처리를 취소하거나 공지를 만드는 API 가 문서에 없다)',
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 공지 = '';
  await test.step('읽지 않은 게시 중인 공지 조회', async () => {
    const 목록 = await 공지목록(request, 토큰);
    const 고른 = 목록.find((항목) => 항목.read === false);
    공지 = typeof 고른?.id === 'string' ? 고른.id : '';
    await verify('read 가 false 인 게시 중인 공지가 조회된다', 공지 !== '', true, { blocker: true });
  });
  await test.step("게시 중인 공지에 POST /api/v1/announcements/{id}/dismiss 호출", async () => {
    await request.post(`/api/v1/announcements/${공지}/dismiss`, { headers: 인증머리(토큰) });
    const 목록 = await 공지목록(request, 토큰);
    await verify("공지의 read 가 true 로 반환된다", 목록.find((항목) => 항목.id === 공지)?.read, true);
  });
});
