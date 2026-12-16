import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 지급회수 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-059',
  name: 'POST /opsapi/grants/{id}/recall 을 없는 지급 번호로 호출 시 응답 코드가 404 로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(404),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('POST /opsapi/grants/{id}/recall 을 없는 지급 번호로 호출', async () => {
    const 응답 = await 지급회수(admin, 999999999, '[QA] 없는 지급 회수');
    await verify('응답 코드가 404 로 반환된다', 응답?.status(), expected.응답코드);
  });
});
