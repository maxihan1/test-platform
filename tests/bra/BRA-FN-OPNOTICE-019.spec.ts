import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-019',
  name: 'PUT /opsapi/notices/{id} 를 없는 번호로 호출 시 응답 코드가 404 로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(404),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('PUT /opsapi/notices/{id} 를 없는 번호로 호출', async () => {
    const 응답 = await admin.put('/opsapi/notices/999999999', { data: QA공지본문() });
    await verify('응답 코드가 404 로 반환된다', 응답.status(), expected.응답코드);
  });
});
