import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-024',
  name: 'POST /api/login 을 깨진 JSON 본문으로 호출 시 application/problem+json 형식의 400 응답이 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
    응답형식: z.string().describe('응답 형식').default('application/problem+json'),
  }),
});

test(spec, async ({ request, expected }) => {
  await test.step('POST /api/login 을 깨진 JSON 본문으로 호출', async () => {
    const 응답 = await request.post('/api/login', { headers: { 'content-type': 'application/json' }, data: '{' });
    const 코드 = await verify('로그인 응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
    const 형식 = await verify('로그인 응답 형식이 application/problem+json 으로 반환된다', (응답.headers()['content-type'] ?? '').includes(expected.응답형식), true);
    await verify('application/problem+json 형식의 400 응답이 반환된다', 코드 && 형식, true);
  });
});
