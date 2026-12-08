import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꼬리표 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-029',
  name: 'POST /api/serverlogin 을 틀린 공유 비밀로 호출 시 "Invalid password" 본문의 400 응답이 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
    본문: z.string().describe('응답 본문').default('Invalid password'),
  }),
});

test(spec, async ({ request, expected }) => {
  await test.step('POST /api/serverlogin 을 틀린 공유 비밀로 호출', async () => {
    const 응답 = await request.post('/api/serverlogin', { data: { SharedSecret: `qa-wrong-${꼬리표()}` } });
    const 코드 = await verify('서버 로그인 응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
    const 본문 = await verify('서버 로그인 응답 본문이 "Invalid password" 로 반환된다', await 응답.text(), expected.본문);
    await verify('"Invalid password" 본문의 400 응답이 반환된다', 코드 && 본문, true);
  });
});
