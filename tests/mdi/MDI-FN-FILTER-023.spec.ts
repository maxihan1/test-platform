import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 필터만들기, 필터지우기, 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-FILTER-023',
  name: "status_id 로 POST /api/v2/filters/{filter_id}/statuses 호출 후 목록 조회 시 필터 글 목록에 더한 글이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 머리 = 인증머리(params.user1Password);
  let 번호 = '';
  let 글번호 = '';
  try {
    await test.step("내 글과 내 필터 생성", async () => {
      글번호 = (await 글쓰기(request, params.user1Password, { status: `${고유이름('filter-status')} 필터 글 준비`, visibility: 'unlisted' })).id;
      번호 = (await 필터만들기(request, params.user1Password, { title: 고유이름('filter'), context: ['home'], filter_action: 'warn' })).id;
      await verify('내 글과 내 필터가 생성된다', 번호 === '' || 글번호 === '', false, { blocker: true });
    });
    await test.step("status_id 로 POST /api/v2/filters/{filter_id}/statuses 호출 후 목록 조회", async () => {
      await request.post(`/api/v2/filters/${번호}/statuses`, { headers: 머리, data: { status_id: 글번호 } });
      const 받은 = await 응답읽기(await request.get(`/api/v2/filters/${번호}/statuses`, { headers: 머리 }));
      await verify("필터 글 목록에 더한 글이 반환된다", 줄목록(받은.body).map((s) => s.status_id).includes(글번호), true);
    });
  } finally {
    await 필터지우기(request, params.user1Password, 번호);
    await 글지우기(request, params.user1Password, 글번호);
  }
});
