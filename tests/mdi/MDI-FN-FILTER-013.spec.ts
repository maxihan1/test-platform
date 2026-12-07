import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 필터만들기, 필터지우기, 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-013',
  name: "keyword · whole_word 로 POST /api/v2/filters/{filter_id}/keywords 호출 후 목록 조회 시 키워드 목록에 더한 키워드가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.user1Password);
  const 이름 = 고유이름('filter');
  const 키워드 = 고유이름('kw');
  let 번호 = '';
  try {
    await test.step("내 필터 생성", async () => {
      const 만든 = await 필터만들기(request, params.user1Password, { title: 이름, context: ['home'], filter_action: 'warn' });
      번호 = 만든.id;
      await verify('내 필터가 생성된다', 번호 === '', false, { blocker: true });
    });
    await test.step("keyword · whole_word 로 POST /api/v2/filters/{filter_id}/keywords 호출 후 목록 조회", async () => {
      await request.post(`/api/v2/filters/${번호}/keywords`, { headers: 머리, data: { keyword: 키워드, whole_word: true } });
      const 받은 = await 응답읽기(await request.get(`/api/v2/filters/${번호}/keywords`, { headers: 머리 }));
      await verify("키워드 목록에 더한 키워드가 반환된다", 줄목록(받은.body).map((k) => k.keyword).includes(키워드), true);
    });
  } finally {
    await 필터지우기(request, params.user1Password, 번호);
  }
});
