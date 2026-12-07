import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공지목록, 공지반응, 공지반응바꾸기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ANNC-005',
  name: "게시 중인 공지에 PUT /api/v1/announcements/{id}/reactions/👍 호출 시 공지 reactions 에 👍 가 반환된다",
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
  try {
    await test.step('내가 👍 를 달지 않은 게시 중인 공지 조회', async () => {
      const 목록 = await 공지목록(request, 토큰);
      const 고른 = [...목록].reverse().find((항목) => 공지반응(항목, '👍')?.me !== true);
      공지 = typeof 고른?.id === 'string' ? 고른.id : '';
      await verify('내가 👍 를 달지 않은 공지가 조회된다', 공지 !== '', true, { blocker: true });
    });
    await test.step("게시 중인 공지에 PUT /api/v1/announcements/{id}/reactions/👍 호출", async () => {
      await 공지반응바꾸기(request, 토큰, 공지, '👍', true);
      const 목록 = await 공지목록(request, 토큰);
      await verify("공지 reactions 에 👍 가 반환된다", 공지반응(목록.find((항목) => 항목.id === 공지), '👍') !== undefined, true);
    });
  } finally {
    if (공지 !== '') await 공지반응바꾸기(request, 토큰, 공지, '👍', false);
  }
});
