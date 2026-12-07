import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글쓰기, 글지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-024',
  name: "내 글에 quote_approval_policy=nobody 로 PUT /api/v1/statuses/{id}/interaction_policy 호출 시 글의 quote_approval 이 바뀐 범위로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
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
    await test.step('내 글에 quote_approval_policy=nobody 로 PUT /api/v1/statuses/{id}/interaction_policy 호출', async () => {
      const 응답 = await request.put(`/api/v1/statuses/${글}/interaction_policy`, { headers: 인증머리(params.user1Password), data: { quote_approval_policy: 'nobody' } });
      const 몸 = (await 응답.json().catch(() => ({}))) as Record<string, unknown>;
      const 범위 = (몸.quote_approval ?? {}) as Record<string, unknown>;
      const 자동 = await verify('quote_approval 의 automatic 이 빈 목록으로 반환된다', Array.isArray(범위.automatic) ? 범위.automatic.join(',') : '없음', '');
      const 수동 = await verify('quote_approval 의 manual 이 빈 목록으로 반환된다', Array.isArray(범위.manual) ? 범위.manual.join(',') : '없음', '');
      await verify('글의 quote_approval 이 바뀐 범위로 반환된다', 자동 && 수동, true);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
  }
});
