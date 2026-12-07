import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 인증머리, 리스트지우기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-COMMON-002',
  name: "JSON 본문으로 title 을 담아 POST /api/v1/lists 호출 시 만든 리스트의 title 이 보낸 값으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    리스트제목: z.string().describe('리스트 제목 — 1자 이상 글자').default('qa-공통 리스트'),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 번호 = '';
  try {
    await test.step("JSON 본문으로 title 을 담아 POST /api/v1/lists 호출", async () => {
      const 응답 = await request.post('/api/v1/lists', { headers: 인증머리(params.user1Password), data: { title: params.리스트제목 } });
      const 몸 = (await 응답.json()) as Record<string, unknown>;
      번호 = typeof 몸.id === 'string' ? 몸.id : '';
      await verify("만든 리스트의 title 이 보낸 값으로 반환된다", 몸.title, params.리스트제목);
    });
  } finally {
    await 리스트지우기(request, params.user1Password, 번호);
  }
});
