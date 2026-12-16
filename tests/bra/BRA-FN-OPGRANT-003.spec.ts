import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-003',
  name: 'GET /opsapi/grants 호출 시 total 과 지급 건 목록이 든 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/grants 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, '/opsapi/grants');
    const 코드 = await verify('지급 이력 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    const 총수 = await verify('지급 이력 응답에 total 숫자가 반환된다', typeof 값.total, 'number');
    const 목록 = await verify('지급 이력 응답에 items 배열이 반환된다', Array.isArray(값.items), true);
    await verify('total 과 지급 건 목록이 든 200 응답이 반환된다', 코드 && 총수 && 목록, true);
  });
});
