import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꼬리표, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-038',
  name: 'POST /opsapi/login 을 틀린 비밀번호로 호출 시 "UNAUTHORIZED" 코드와 "아이디 또는 비밀번호가 맞지 않습니다" 문구의 401 응답이 반환된다',
  apiDoc: 2,
  precondition: ['운영자 계정'],
  techniques: ['동등 분할'],
  params: z.object({
    opsId: z.string().describe('운영자 아이디').optional().meta({ secret: true, account: '운영자' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
    오류코드: z.string().describe('오류 코드').default('UNAUTHORIZED'),
    문구: z.string().describe('오류 문구').default('아이디 또는 비밀번호가 맞지 않습니다'),
  }),
});

test(spec, async ({ request, params, expected }) => {
  await test.step('POST /opsapi/login 을 틀린 비밀번호로 호출', async () => {
    const 응답 = await request.post('/opsapi/login', { data: { userName: params.opsId ?? '', password: `Wrong-${꼬리표()}` } });
    const 값 = await 본문읽기(응답);
    const 코드 = await verify('로그인 응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    const 오류 = await verify('오류 코드가 UNAUTHORIZED 로 반환된다', 값.code, expected.오류코드);
    const 문구 = await verify('message 가 "아이디 또는 비밀번호가 맞지 않습니다" 로 반환된다', 값.message, expected.문구);
    await verify('"UNAUTHORIZED" 코드와 "아이디 또는 비밀번호가 맞지 않습니다" 문구의 401 응답이 반환된다', 코드 && 오류 && 문구, true);
  });
});
