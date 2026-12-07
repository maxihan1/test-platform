import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공지목록, 공지반응, 공지반응바꾸기 } from './helpers/account.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ANNC-007',
  name: "반응을 단 공지에 DELETE /api/v1/announcements/{id}/reactions/👍 호출 시 공지 reactions 에서 👍 가 빠진다",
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
  let 원래단반응 = false;
  try {
    await test.step('공지에 👍 반응 달기', async () => {
      const 목록 = await 공지목록(request, 토큰);
      const 고른 = 목록.find((항목) => {
        const 반응 = 공지반응(항목, '👍');
        return 반응 === undefined || (반응.me === true && 반응.count === 1);
      });
      공지 = typeof 고른?.id === 'string' ? 고른.id : '';
      원래단반응 = 공지반응(고른, '👍')?.me === true;
      if (공지 !== '') await 공지반응바꾸기(request, 토큰, 공지, '👍', true);
      const 다시 = await 공지목록(request, 토큰);
      await verify('공지 reactions 에 내가 단 👍 가 조회된다', 공지반응(다시.find((항목) => 항목.id === 공지), '👍')?.me, true, { blocker: true });
    });
    await test.step("반응을 단 공지에 DELETE /api/v1/announcements/{id}/reactions/👍 호출", async () => {
      await 공지반응바꾸기(request, 토큰, 공지, '👍', false);
      const 목록 = await 공지목록(request, 토큰);
      await verify("공지 reactions 에서 👍 가 빠진다", 공지반응(목록.find((항목) => 항목.id === 공지), '👍') === undefined, true);
    });
  } finally {
    if (공지 !== '') await 공지반응바꾸기(request, 토큰, 공지, '👍', 원래단반응);
  }
});
