import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-001',
  name: 'POST /opsapi/login 을 맞는 아이디와 비밀번호로 호출 시 토큰과 운영자 id · userName · displayName 이 든 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['운영자 계정'],
  params: z.object({
    opsId: z.string().describe('운영자 아이디').optional().meta({ secret: true, account: '운영자' }),
    opsPassword: z.string().describe('운영자 비밀번호').optional().meta({ secret: true, account: '운영자' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, params, expected }) => {
  await test.step('POST /opsapi/login 을 맞는 아이디와 비밀번호로 호출', async () => {
    const 응답 = await request.post('/opsapi/login', { data: { userName: params.opsId ?? '', password: params.opsPassword ?? '' } });
    const 값 = await 본문읽기(응답);
    const 운영자 = (값.operator ?? {}) as Record<string, unknown>;
    const 코드 = await verify('로그인 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    const 토큰 = await verify('token 이 빈 글이 아닌 값으로 반환된다', String(값.token ?? '') !== '', true);
    const 번호 = await verify('operator.id 가 숫자로 반환된다', typeof 운영자.id, 'number');
    const 아이디 = await verify('operator.userName 이 로그인한 아이디로 반환된다', String(운영자.userName ?? '').toLowerCase(), (params.opsId ?? '').toLowerCase());
    const 이름 = await verify('operator.displayName 이 빈 글이 아닌 값으로 반환된다', String(운영자.displayName ?? '') !== '', true);
    await verify('토큰과 운영자 id · userName · displayName 이 든 200 응답이 반환된다', 코드 && 토큰 && 번호 && 아이디 && 이름, true);
  });
});
