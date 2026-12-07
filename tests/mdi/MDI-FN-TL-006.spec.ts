import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 리스트만들기, 리스트지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-TL-006',
  name: "내 리스트로 GET /api/v1/timelines/list/{list_id} 호출 시 리스트 타임라인 글 배열이 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 리스트 = '';
  try {
    await test.step('내 리스트 작성', async () => {
      리스트 = (await 리스트만들기(request, params.user1Password, { title: 고유이름('list') })).id;
      await verify('내 리스트가 작성된다', 리스트 !== '', true, { blocker: true });
    });
    await test.step('내 리스트로 GET /api/v1/timelines/list/{list_id} 호출', async () => {
      const 응답 = await request.get(`/api/v1/timelines/list/${리스트}`, { headers: 인증머리(params.user1Password) });
      const 몸 = (await 응답.json().catch(() => null)) as unknown;
      await verify('리스트 타임라인 글 배열이 반환된다', Array.isArray(몸), true);
    });
  } finally {
    await 리스트지우기(request, params.user1Password, 리스트);
  }
});
