import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꼬리표, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-037',
  name: 'POST /opsapi/login 을 없는 아이디로 호출 시 "UNAUTHORIZED" 코드와 "아이디 또는 비밀번호가 맞지 않습니다" 문구의 401 응답이 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
    오류코드: z.string().describe('오류 코드').default('UNAUTHORIZED'),
    문구: z.string().describe('오류 문구').default('아이디 또는 비밀번호가 맞지 않습니다'),
  }),
});

test(spec, async ({ request, expected }) => {
  await test.step('POST /opsapi/login 을 없는 아이디로 호출', async () => {
    const 응답 = await request.post('/opsapi/login', { data: { userName: `qa-no-${꼬리표()}`, password: `Pw-${꼬리표()}` } });
    const 값 = await 본문읽기(응답);
    const 코드 = await verify('로그인 응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    const 오류 = await verify('오류 코드가 UNAUTHORIZED 로 반환된다', 값.code, expected.오류코드);
    const 문구 = await verify('message 가 "아이디 또는 비밀번호가 맞지 않습니다" 로 반환된다', 값.message, expected.문구);
    await verify('"UNAUTHORIZED" 코드와 "아이디 또는 비밀번호가 맞지 않습니다" 문구의 401 응답이 반환된다', 코드 && 오류 && 문구, true);
  });
});
