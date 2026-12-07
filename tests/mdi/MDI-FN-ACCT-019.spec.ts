import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호, 고유이름, 리스트만들기, 리스트지우기, 인증머리 } from './helpers/api.helper.js';
import { 리스트구성원넣기 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-ACCT-019',
  name: "팔로우한 계정을 넣은 내 리스트가 있는 상태로 GET /api/v1/accounts/{id}/lists 호출 시 그 계정이 든 내 리스트가 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  const 토큰 = params.user1Password;
  let 계정 = '';
  let 리스트 = '';
  try {
    await test.step('팔로우한 hana_photo 를 넣은 내 리스트 만들기', async () => {
      계정 = await 계정번호(request, 'hana_photo');
      리스트 = (await 리스트만들기(request, 토큰, { title: 고유이름('acct-019') })).id;
      const 넣기 = await 리스트구성원넣기(request, 토큰, 리스트, 계정);
      await verify('내 리스트에 hana_photo 가 들어간다', 넣기, 200, { blocker: true });
    });
    await test.step("팔로우한 계정을 넣은 내 리스트가 있는 상태로 GET /api/v1/accounts/{id}/lists 호출", async () => {
      const 응답 = await request.get(`/api/v1/accounts/${계정}/lists`, { headers: 인증머리(토큰) });
      const 목록 = (await 응답.json()) as { id?: unknown }[];
      await verify("그 계정이 든 내 리스트가 반환된다", 목록.some((항목) => 항목.id === 리스트), true);
    });
  } finally {
    await 리스트지우기(request, 토큰, 리스트);
  }
});
