import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 리스트만들기, 리스트지우기, 인증머리, 줄목록 } from './helpers/api.helper.js';
import { 응답읽기, 팔로우한계정번호 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-LIST-015',
  name: "팔로우한 계정을 POST /api/v1/lists/{id}/accounts 로 추가 후 구성원 조회 시 구성원에 추가한 계정이 반환된다",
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
  let 계정 = '';
  try {
    await test.step("내 리스트와 팔로우한 계정 준비", async () => {
      번호 = (await 리스트만들기(request, params.user1Password, { title: 고유이름('list') })).id;
      계정 = await 팔로우한계정번호(request, params.user1Password);
      await verify('내 리스트와 팔로우한 계정이 준비된다', 번호 === '' || 계정 === '', false, { blocker: true });
    });
    await test.step("팔로우한 계정을 POST /api/v1/lists/{id}/accounts 로 추가 후 구성원 조회", async () => {
      await request.post(`/api/v1/lists/${번호}/accounts`, { headers: 머리, data: { account_ids: [계정] } });
      const 받은 = await 응답읽기(await request.get(`/api/v1/lists/${번호}/accounts`, { headers: 머리 }));
      await verify("구성원에 추가한 계정이 반환된다", 줄목록(받은.body).map((a) => a.id).includes(계정), true);
    });
  } finally {
    await 리스트지우기(request, params.user1Password, 번호);
  }
});
