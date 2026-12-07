import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 리스트만들기, 리스트지우기, 인증머리 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-LIST-005',
  name: "title · replies_policy=followed · exclusive=true 로 POST /api/v1/lists 호출 후 조회 · 삭제 · 다시 조회 시 만든 리스트가 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.user1Password);
  const 이름 = 고유이름('list');
  let 번호 = '';
  try {
    await test.step("title · replies_policy=followed · exclusive=true 로 POST /api/v1/lists 호출 후 조회 · 삭제 · 다시 조회", async () => {
      번호 = (await 리스트만들기(request, params.user1Password, { title: 이름, replies_policy: 'followed', exclusive: true })).id;
      const 조회 = await 응답읽기(await request.get(`/api/v1/lists/${번호}`, { headers: 머리 }));
      const 제목 = await verify('만든 리스트의 title 이 조회된다', 조회.body.title, 이름);
      const 답글 = await verify('만든 리스트의 replies_policy 가 followed 로 조회된다', 조회.body.replies_policy, 'followed');
      const 전용 = await verify('만든 리스트의 exclusive 가 true 로 조회된다', 조회.body.exclusive, true);
      const 있다 = 제목 && 답글 && 전용;
      await request.delete(`/api/v1/lists/${번호}`, { headers: 머리 });
      const 다시 = await request.get(`/api/v1/lists/${번호}`, { headers: 머리 });
      const 없다 = await verify('삭제 뒤 리스트 조회 응답 코드가 404 로 반환된다', 다시.status(), 404);
      await verify("만든 리스트가 조회되고 삭제 뒤 조회 응답 코드가 404 로 반환된다", 있다 && 없다, true);
    });
  } finally {
    await 리스트지우기(request, params.user1Password, 번호);
  }
});
