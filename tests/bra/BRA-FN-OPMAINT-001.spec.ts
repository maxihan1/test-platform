import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPMAINT-001',
  name: 'GET /opsapi/maintenance 호출 시 id 가 1 인 점검 설정이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    설정번호: z.number().describe('점검 설정 번호').default(1),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/maintenance 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, '/opsapi/maintenance');
    await verify('점검 설정 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    await verify('id 가 1 인 점검 설정이 반환된다', 값.id, expected.설정번호);
  });
});
