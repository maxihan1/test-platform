import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 제재걸기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-030',
  name: 'POST /opsapi/users/{id}/sanctions 를 없는 계정 번호로 호출 시 응답 코드가 404 로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(404),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('POST /opsapi/users/{id}/sanctions 를 없는 계정 번호로 호출', async () => {
    const 응답 = await 제재걸기(admin, 999999999, { type: 'SUSPEND', reason: '[QA] 없는 계정 정지' });
    await verify('응답 코드가 404 로 반환된다', 응답.status(), expected.응답코드);
  });
});
