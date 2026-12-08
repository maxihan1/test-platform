import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-016',
  name: 'POST /api/getallplayercharacters 를 토큰 없이 호출 시 본문 없는 401 응답과 "WWW-Authenticate: Bearer" 헤더가 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
    인증방식: z.string().describe('WWW-Authenticate 헤더의 인증 방식').default('Bearer'),
  }),
});

test(spec, async ({ request, expected }) => {
  await test.step('POST /api/getallplayercharacters 를 토큰 없이 호출', async () => {
    const 응답 = await request.post('/api/getallplayercharacters', { data: {} });
    const 코드 = await verify('캐릭터 목록 응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    const 본문 = await verify('캐릭터 목록 응답 본문이 빈 값으로 반환된다', await 응답.text(), '');
    const 머리 = await verify('"WWW-Authenticate" 헤더가 "Bearer" 로 시작하는 값으로 반환된다', (응답.headers()['www-authenticate'] ?? '').startsWith(expected.인증방식), true);
    await verify('본문 없는 401 응답과 "WWW-Authenticate: Bearer" 헤더가 반환된다', 코드 && 본문 && 머리, true);
  });
});
