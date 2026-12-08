import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 서명바꾼토큰, 운영자토큰받기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-006',
  name: 'GET /opsapi/me 를 서명을 바꾼 운영자 토큰으로 호출 시 응답 코드가 401 로 반환된다',
  apiDoc: 2,
  precondition: ['운영자 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    opsId: z.string().describe('운영자 아이디').optional().meta({ secret: true, account: '운영자' }),
    opsPassword: z.string().describe('운영자 비밀번호').optional().meta({ secret: true, account: '운영자' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';

  await test.step('운영자 계정으로 운영자 토큰 발급', async () => {
    토큰 = (await 운영자토큰받기(request, params.opsId ?? '', params.opsPassword ?? '')).토큰;
    await verify('운영자 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
  });

  await test.step('GET /opsapi/me 를 서명을 바꾼 운영자 토큰으로 호출', async () => {
    const 응답 = await request.get('/opsapi/me', { headers: 인증머리(서명바꾼토큰(토큰)) });
    await verify('응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
  });
});
