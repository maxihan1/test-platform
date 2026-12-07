import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 추천해시태그더하기, 추천해시태그목록, 추천해시태그지우기, 태그이름 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-032',
  name: "추천 해시태그 10개 상태에서 GET /api/v1/featured_tags 호출 시 추천 해시태그 10개가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['경계값 분석'],
});

test(spec, async ({ request, params }) => {
  const 더한번호: string[] = [];
  try {
    await test.step("추천 해시태그 10개까지 추가", async () => {
      const 있던수 = (await 추천해시태그목록(request, params.user1Password)).length;
      let 실패 = 0;
      for (let i = 있던수; i < 10; i += 1) {
        const 더함 = await 추천해시태그더하기(request, params.user1Password, 태그이름());
        if (더함.id === '') 실패 += 1;
        else 더한번호.push(더함.id);
      }
      await verify('추천 해시태그 추가 요청이 모두 처리된다', 실패, 0, { blocker: true });
    });
    await test.step("추천 해시태그 10개 상태에서 GET /api/v1/featured_tags 호출", async () => {
      const 목록 = await 추천해시태그목록(request, params.user1Password);
      await verify("추천 해시태그 10개가 반환된다", 목록.length, 10);
    });
  } finally {
    for (const 번호 of 더한번호) await 추천해시태그지우기(request, params.user1Password, 번호);
  }
});
