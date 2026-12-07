import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 프로필그림올리기, 프로필그림지우기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ME-022',
  name: "내가 올린 헤더 이미지를 DELETE /api/v1/profile/header 로 삭제 시 헤더 이미지가 기본 그림 주소로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  try {
    await test.step('헤더 이미지 올리기', async () => {
      const 올린 = await 프로필그림올리기(request, 토큰, 'header');
      const 주소 = String(올린.body.header ?? '');
      await verify('올린 헤더 이미지 주소가 반환된다', 주소 !== '' && !주소.endsWith('/headers/original/missing.png'), true, { blocker: true });
    });
    await test.step("내가 올린 헤더 이미지를 DELETE /api/v1/profile/header 로 삭제", async () => {
      const 지운 = await 프로필그림지우기(request, 토큰, 'header');
      await verify("헤더 이미지가 기본 그림 주소로 반환된다", String(지운.body.header ?? '').endsWith('/headers/original/missing.png'), true);
    });
  } finally {
    await 프로필그림지우기(request, 토큰, 'header');
  }
});
