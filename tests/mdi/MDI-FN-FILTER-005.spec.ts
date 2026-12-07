import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 필터만들기, 필터지우기, 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-005',
  name: "title · context[]=home · filter_action=warn · keywords_attributes 로 POST /api/v2/filters 호출 후 조회 · 삭제 · 다시 조회 시 만든 필터가 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다",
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
    await test.step("title · context[]=home · filter_action=warn · keywords_attributes 로 POST /api/v2/filters 호출 후 조회 · 삭제 · 다시 조회", async () => {
      번호 = (await 필터만들기(request, params.user1Password, {
        title: 이름, context: ['home'], filter_action: 'warn', keywords_attributes: [{ keyword: 키워드, whole_word: true }],
      })).id;
      const 조회 = await 응답읽기(await request.get(`/api/v2/filters/${번호}`, { headers: 머리 }));
      const 제목 = await verify('만든 필터의 title 이 조회된다', 조회.body.title, 이름);
      const 맥락 = await verify('만든 필터의 context 가 home 으로 조회된다', JSON.stringify(조회.body.context), '["home"]');
      const 동작 = await verify('만든 필터의 filter_action 이 warn 으로 조회된다', 조회.body.filter_action, 'warn');
      const 키워드들 = 줄목록({ items: 조회.body.keywords }).map((k) => `${String(k.keyword)}:${String(k.whole_word)}`);
      const 낱말 = await verify('만든 필터의 keywords 에 보낸 키워드가 whole_word true 로 조회된다', 키워드들.join(', '), `${키워드}:true`);
      const 있다 = 제목 && 맥락 && 동작 && 낱말;
      await request.delete(`/api/v2/filters/${번호}`, { headers: 머리 });
      const 다시 = await request.get(`/api/v2/filters/${번호}`, { headers: 머리 });
      const 없다 = await verify('삭제 뒤 필터 조회 응답 코드가 404 로 반환된다', 다시.status(), 404);
      await verify("만든 필터가 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다", 있다 && 없다, true);
    });
  } finally {
    await 필터지우기(request, params.user1Password, 번호);
  }
});
