import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기, 운영자토큰받기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-002',
  name: 'GET /opsapi/me 를 운영자 토큰으로 호출 시 로그인한 운영자의 userName 이 든 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['운영자 계정 로그인 상태'],
  params: z.object({
    opsId: z.string().describe('운영자 아이디').optional().meta({ secret: true, account: '운영자' }),
    opsPassword: z.string().describe('운영자 비밀번호').optional().meta({ secret: true, account: '운영자' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';

  await test.step('운영자 계정으로 POST /opsapi/login 호출', async () => {
    const 결과 = await 운영자토큰받기(request, params.opsId ?? '', params.opsPassword ?? '');
    토큰 = 결과.토큰;
    await verify('운영자 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
  });

  await test.step('GET /opsapi/me 를 운영자 토큰으로 호출', async () => {
    const 응답 = await request.get('/opsapi/me', { headers: 인증머리(토큰) });
    const 값 = await 본문읽기(응답);
    const 코드 = await verify('내 정보 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    const 아이디 = await verify('userName 이 로그인한 운영자 아이디로 반환된다', String(값.userName ?? '').toLowerCase(), (params.opsId ?? '').toLowerCase());
    await verify('로그인한 운영자의 userName 이 든 200 응답이 반환된다', 코드 && 아이디, true);
  });
});
