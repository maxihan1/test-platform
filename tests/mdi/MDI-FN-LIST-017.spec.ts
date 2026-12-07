import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 리스트만들기, 리스트지우기, 인증머리 } from './helpers/api.helper.js';
import { 팔로우한계정번호 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-LIST-017',
  name: "구성원을 DELETE /api/v1/lists/{id}/accounts 로 제거 후 구성원 조회 시 구성원이 빈 배열로 반환된다",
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
    await test.step("내 리스트에 팔로우한 계정 1건 추가", async () => {
      번호 = (await 리스트만들기(request, params.user1Password, { title: 고유이름('list') })).id;
      계정 = await 팔로우한계정번호(request, params.user1Password);
      const 넣음 = await request.post(`/api/v1/lists/${번호}/accounts`, { headers: 머리, data: { account_ids: [계정] } });
      await verify('리스트에 구성원 1건이 추가된다', 넣음.status(), 200, { blocker: true });
    });
    await test.step("구성원을 DELETE /api/v1/lists/{id}/accounts 로 제거 후 구성원 조회", async () => {
      await request.delete(`/api/v1/lists/${번호}/accounts`, { headers: 머리, data: { account_ids: [계정] } });
      const 응답 = await request.get(`/api/v1/lists/${번호}/accounts`, { headers: 머리 });
      await verify("구성원이 빈 배열로 반환된다", (await 응답.text()).trim(), '[]');
    });
  } finally {
    await 리스트지우기(request, params.user1Password, 번호);
  }
});
