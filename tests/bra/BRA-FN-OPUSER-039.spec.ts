import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-039',
  name: 'GET /opsapi/users/{id} 를 없는 계정 번호로 호출 시 "NOT_FOUND" 코드의 404 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(404),
    오류코드: z.string().describe('오류 코드').default('NOT_FOUND'),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/users/{id} 를 없는 계정 번호로 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, '/opsapi/users/999999999');
    const 코드 = await verify('계정 상세 응답 코드가 404 로 반환된다', 상태, expected.응답코드);
    const 오류 = await verify('오류 코드가 NOT_FOUND 로 반환된다', 값.code, expected.오류코드);
    await verify('"NOT_FOUND" 코드의 404 응답이 반환된다', 코드 && 오류, true);
  });
});
