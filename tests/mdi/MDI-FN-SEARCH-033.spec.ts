import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 추천해시태그더하기, 추천해시태그목록, 추천해시태그지우기, 태그이름 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-SEARCH-033',
  name: '추천 해시태그 10개 상태에서 11번째 추가 시 응답 코드가 422 이고 error 에 "추천 해시태그 최대 개수를 초과합니다" 가 반환된다',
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
    await test.step("추천 해시태그 10개 채우기", async () => {
      const 있던수 = (await 추천해시태그목록(request, params.user1Password)).length;
      for (let i = 있던수; i < 10; i += 1) {
        const 더함 = await 추천해시태그더하기(request, params.user1Password, 태그이름());
        if (더함.id !== '') 더한번호.push(더함.id);
      }
      const 지금수 = (await 추천해시태그목록(request, params.user1Password)).length;
      await verify('추천 해시태그가 10개 등록된다', 지금수, 10, { blocker: true });
    });
    await test.step("추천 해시태그 10개 상태에서 11번째 추가", async () => {
      const 더함 = await 추천해시태그더하기(request, params.user1Password, 태그이름());
      if (더함.id !== '') 더한번호.push(더함.id);
      const 코드 = await verify('상태 코드가 422 로 반환된다', 더함.status, 422);
      const 오류 = await verify('error 에 "추천 해시태그 최대 개수를 초과합니다" 가 포함된다', String(더함.body.error ?? '').includes('추천 해시태그 최대 개수를 초과합니다'), true);
      await verify('응답 코드가 422 이고 error 에 "추천 해시태그 최대 개수를 초과합니다" 가 반환된다', 코드 && 오류, true);
    });
  } finally {
    for (const 번호 of 더한번호) await 추천해시태그지우기(request, params.user1Password, 번호);
  }
});
