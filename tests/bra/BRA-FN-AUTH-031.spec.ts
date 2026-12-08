import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임로그인, 꼬리표 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-031',
  name: 'POST /api/login 을 빈 아이디로 호출 시 응답 코드가 401 로 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
  }),
});

test(spec, async ({ request, expected }) => {
  await test.step('POST /api/login 을 빈 아이디로 호출', async () => {
    const 응답 = await 게임로그인(request, '', `Pw-${꼬리표()}`);
    await verify('응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
  });
});
