import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'BRA-FN-STATUS-012',
  name: 'POST /api/getaccountrestrictions 를 토큰 없이 호출 시 본문 없는 401 응답이 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
  }),
});

test(spec, async ({ request, expected }) => {
  await test.step('POST /api/getaccountrestrictions 를 토큰 없이 호출', async () => {
    const 응답 = await request.post('/api/getaccountrestrictions', { data: { AccountId: 0 } });
    const 코드 = await verify('제한 상태 응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    const 본문 = await verify('제한 상태 응답 본문이 빈 값으로 반환된다', await 응답.text(), '');
    await verify('본문 없는 401 응답이 반환된다', 코드 && 본문, true);
  });
});
