import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-001',
  name: 'GET /opsapi/summary 를 고정 운영 키로 호출 시 응답 코드가 200 으로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/summary 를 고정 운영 키로 호출', async () => {
    const 응답 = await admin.get('/opsapi/summary');
    await verify('응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
  });
});
