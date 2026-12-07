import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고유이름, 글지우기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'MDI-FN-STATUS-107',
  name: "같은 Idempotency-Key 로 글 작성 두 번 시 두 응답의 글 id 가 같은 값으로 반환된다",
  apiDoc: 1,
  precondition: ["일반 회원 토큰 보유"],
  params: z.object({
    user1Password: z.string().describe('일반 회원 토큰').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

test(spec, async ({ request, params }) => {
  let 글 = '';
  let 둘째글 = '';
  const 키 = 고유이름('idem');
  const 원문 = 고유이름('idem');
  try {
    await test.step('같은 Idempotency-Key 로 글 작성 두 번', async () => {
      const 머리칸 = { ...인증머리(params.user1Password), 'Idempotency-Key': 키 };
      const 첫 = await request.post('/api/v1/statuses', { headers: 머리칸, data: { status: 원문, visibility: 'unlisted' } });
      const 첫몸 = (await 첫.json().catch(() => ({}))) as Record<string, unknown>;
      글 = typeof 첫몸.id === 'string' ? 첫몸.id : '';
      await verify('첫 번째 글이 작성된다', 글 !== '', true, { blocker: true });
      const 둘 = await request.post('/api/v1/statuses', { headers: 머리칸, data: { status: 원문, visibility: 'unlisted' } });
      const 둘몸 = (await 둘.json().catch(() => ({}))) as Record<string, unknown>;
      if (typeof 둘몸.id === 'string' && 둘몸.id !== 글) 둘째글 = 둘몸.id;
      await verify('두 응답의 글 id 가 같은 값으로 반환된다', 둘몸.id, 글);
    });
  } finally {
    await 글지우기(request, params.user1Password, 글);
    await 글지우기(request, params.user1Password, 둘째글);
  }
});
