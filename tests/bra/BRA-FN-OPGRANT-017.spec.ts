import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-017',
  name: 'GET /opsapi/logs/items 를 size 없이 호출 시 items 가 50건 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    건수: z.number().describe('items 건수').default(50),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('아이템 흐름 기록 전체 건수 조회', async () => {
    const { 값 } = await 목록조회(admin, '/opsapi/logs/items?size=1');
    await verify('아이템 흐름 기록 total 이 50 이상으로 반환된다', Number(값.total ?? 0) >= expected.건수, true, { blocker: true });
  });

  await test.step('GET /opsapi/logs/items 를 size 없이 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, '/opsapi/logs/items');
    await verify('아이템 흐름 기록 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    await verify('items 가 50건 반환된다', Array.isArray(값.items) ? 값.items.length : -1, expected.건수);
  });
});
