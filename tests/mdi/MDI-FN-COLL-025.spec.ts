import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 인증머리, 컬렉션만들기, 컬렉션지우기, 줄목록 } from './helpers/api.helper.js';
import { 컬렉션넣을계정번호들 } from './helpers/social.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COLL-025',
  name: "계정 25개 컬렉션에 26번째 계정을 항목 추가 시 응답 코드가 422 로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
  techniques: ['동등 분할'],
});

test(spec, async ({ request, params }) => {
  let 계정들: string[] = [];
  let 번호 = '';
  try {
    await test.step("계정 25개를 넣은 내 컬렉션 생성", async () => {
      계정들 = await 컬렉션넣을계정번호들(request, params.user1Password, 26);
      const 만든 = await 컬렉션만들기(request, params.user1Password, { name: 고유이름('coll'), sensitive: false, discoverable: true, account_ids: 계정들.slice(0, 25) });
      번호 = 만든.id;
      const 컬렉션 = (만든.body.collection ?? {}) as Record<string, unknown>;
      await verify('계정 25개를 넣은 컬렉션이 생성된다', 줄목록({ items: 컬렉션.items }).length, 25, { blocker: true });
    });
    await test.step("계정 25개 컬렉션에 26번째 계정을 항목 추가", async () => {
      const 응답 = await request.post(`/api/v1/collections/${번호}/items`, { headers: 인증머리(params.user1Password), data: { account_id: 계정들[25] } });
      await verify("응답 코드가 422 로 반환된다", 응답.status(), 422);
    });
  } finally {
    await 컬렉션지우기(request, params.user1Password, 번호);
  }
});
