import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 추천해시태그더하기, 추천해시태그목록, 추천해시태그지우기, 태그이름 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-028',
  name: "더한 추천 해시태그를 DELETE /api/v1/featured_tags/{id} 로 삭제 후 목록 조회 시 지운 태그가 목록에 반환되지 않는다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 이름 = 태그이름();
  let 번호 = '';
  try {
    await test.step("새 추천 해시태그 추가", async () => {
      번호 = (await 추천해시태그더하기(request, params.user1Password, 이름)).id;
      await verify('추천 해시태그가 추가된다', 번호 === '', false, { blocker: true });
    });
    await test.step("더한 추천 해시태그를 DELETE /api/v1/featured_tags/{id} 로 삭제 후 목록 조회", async () => {
      await 추천해시태그지우기(request, params.user1Password, 번호);
      const 이름들 = (await 추천해시태그목록(request, params.user1Password)).map((t) => t.name);
      await verify("지운 태그가 목록에 반환되지 않는다", 이름들.includes(이름), false);
    });
  } finally {
    await 추천해시태그지우기(request, params.user1Password, 번호);
  }
});
