import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-008',
  name: 'GET /opsapi/users?size=0 호출 시 items 가 1건 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    쪽크기: z.number().int().describe('한 쪽 개수 size — 1 미만이면 같은 결과').default(0),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, params, expected }) => {
  await test.step('GET /opsapi/users?size=0 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, `/opsapi/users?size=${params.쪽크기}`);
    await verify('계정 목록 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    await verify('items 가 1건 반환된다', ((값.items ?? []) as unknown[]).length, 1);
  });
});
