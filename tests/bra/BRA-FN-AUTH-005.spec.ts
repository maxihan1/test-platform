import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-005',
  name: 'GET /opsapi/me 를 고정 운영 키로 호출 시 "UNAUTHORIZED" 코드와 "운영자 로그인이 필요합니다" 문구의 401 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
    오류코드: z.string().describe('오류 코드').default('UNAUTHORIZED'),
    오류문구: z.string().describe('오류 문구').default('운영자 로그인이 필요합니다'),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/me 를 고정 운영 키로 호출', async () => {
    const 응답 = await admin.get('/opsapi/me');
    const 값 = await 본문읽기(응답);
    const 코드 = await verify('운영자 정보 응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    const 오류 = await verify('오류 코드가 UNAUTHORIZED 로 반환된다', 값.code, expected.오류코드);
    const 문구 = await verify('오류 문구가 "운영자 로그인이 필요합니다" 로 반환된다', 값.message, expected.오류문구);
    await verify('"UNAUTHORIZED" 코드와 "운영자 로그인이 필요합니다" 문구의 401 응답이 반환된다', 코드 && 오류 && 문구, true);
  });
});
