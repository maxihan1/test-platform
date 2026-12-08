import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-045',
  name: 'POST /opsapi/sanctions/{id}/release 를 토큰 없이 호출 시 응답 코드가 401 로 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
  }),
});

test(spec, async ({ request, expected }) => {
  await test.step('POST /opsapi/sanctions/{id}/release 를 토큰 없이 호출', async () => {
    const 응답 = await request.post('/opsapi/sanctions/999999999/release', { data: { reason: '[QA] 인증 없는 해제' } });
    await verify('응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
  });
});
