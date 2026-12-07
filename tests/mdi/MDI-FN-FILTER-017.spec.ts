import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 필터만들기, 필터지우기, 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-017',
  name: "내 키워드를 PUT /api/v2/filters/keywords/{id} 로 수정 후 조회 시 키워드의 keyword 가 바꾼 글로 반환된다",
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
  let 키워드번호 = '';
  try {
    await test.step("키워드 하나를 넣은 내 필터 생성", async () => {
      const 만든 = await 필터만들기(request, params.user1Password, { title: 이름, context: ['home'], filter_action: 'warn', keywords_attributes: [{ keyword: 키워드, whole_word: true }] });
      번호 = 만든.id;
      키워드번호 = String(줄목록({ items: 만든.body.keywords })[0]?.id ?? '');
      await verify('키워드가 든 내 필터가 생성된다', 번호 === '' || 키워드번호 === '', false, { blocker: true });
    });
    await test.step("내 키워드를 PUT /api/v2/filters/keywords/{id} 로 수정 후 조회", async () => {
      const 바꾼글 = 고유이름('kw-edit');
      await request.put(`/api/v2/filters/keywords/${키워드번호}`, { headers: 머리, data: { keyword: 바꾼글 } });
      const 받은 = await 응답읽기(await request.get(`/api/v2/filters/keywords/${키워드번호}`, { headers: 머리 }));
      await verify("키워드의 keyword 가 바꾼 글로 반환된다", 받은.body.keyword, 바꾼글);
    });
  } finally {
    await 필터지우기(request, params.user1Password, 번호);
  }
});
