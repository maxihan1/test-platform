import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기 } from './helpers/api.helper.js';
import { 글동작 } from './helpers/status.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-019',
  name: "즐겨찾기된 내 글로 GET /api/v1/statuses/{id}/favourited_by 호출 시 즐겨찾기한 계정이 1건 이상 반환된다",
  apiDoc: 1,
  precondition: ["토큰 없음"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
    user2Password: z.string().describe('두 번째 사용자 토큰').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  try {
    await test.step('준비 글 작성', async () => {
      const 만든 = await 글쓰기(request, params.user1Password, { status: 고유이름('status'), visibility: 'unlisted' });
      글 = 만든.id;
      await verify('준비 글이 작성된다', 글 !== '', true, { blocker: true });
    });
    await test.step('두 번째 사용자가 내 글 즐겨찾기', async () => {
      const 동작 = await 글동작(request, params.user2Password, 글, 'favourite');
      await verify('두 번째 사용자의 즐겨찾기 응답 코드가 200 으로 반환된다', 동작.status, 200, { blocker: true });
    });
    await test.step('즐겨찾기된 내 글로 GET /api/v1/statuses/{id}/favourited_by 호출', async () => {
      const 응답 = await request.get(`/api/v1/statuses/${글}/favourited_by`);
      const 몸 = (await 응답.json().catch(() => null)) as unknown;
      await verify('즐겨찾기한 계정이 1건 이상 반환된다', Array.isArray(몸) && 몸.length >= 1, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
