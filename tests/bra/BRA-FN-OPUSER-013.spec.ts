import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-013',
  name: 'GET /opsapi/users?size=1000 호출 시 items 가 한도인 100건 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('전체 계정 수 조회', async () => {
    const { 값 } = await 목록조회(admin, '/opsapi/users?size=1');
    await verify('전체 계정 수가 100건 이상 반환된다', Number(값.total ?? 0) >= 100, true, { blocker: true });
  });

  await test.step('GET /opsapi/users?size=1000 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, '/opsapi/users?size=1000');
    await verify('계정 목록 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    await verify('items 가 한도인 100건 반환된다', ((값.items ?? []) as unknown[]).length, 100);
  });
});
