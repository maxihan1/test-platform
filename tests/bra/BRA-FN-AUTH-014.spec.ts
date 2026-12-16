import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자토큰받기, 인증머리 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-014',
  name: 'POST /api/getaccountrestrictions 를 운영자 토큰으로 호출 시 본문 없는 401 응답이 반환된다',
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

  await test.step('POST /api/getaccountrestrictions 를 운영자 토큰으로 호출', async () => {
    const 응답 = await request.post('/api/getaccountrestrictions', { headers: 인증머리(토큰), data: { AccountId: 0 } });
    const 코드 = await verify('제한 상태 응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    const 본문 = await verify('제한 상태 응답 본문이 빈 값으로 반환된다', await 응답.text(), '');
    await verify('본문 없는 401 응답이 반환된다', 코드 && 본문, true);
  });
});
