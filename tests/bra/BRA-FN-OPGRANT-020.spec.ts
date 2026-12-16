import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-020',
  name: 'GET /opsapi/logs/items?size=200 호출 시 items 가 200건 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    쪽크기: z.number().int().describe('한 쪽 개수 size — 200 이상이면 같은 결과').default(200),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    건수: z.number().describe('items 건수').default(200),
  }),
});

test(spec, async ({ admin, params, expected }) => {
  await test.step('아이템 흐름 기록 전체 건수 조회', async () => {
    const { 값 } = await 목록조회(admin, '/opsapi/logs/items?size=1');
    await verify('아이템 흐름 기록 total 이 200 이상으로 반환된다', Number(값.total ?? 0) >= expected.건수, true, { blocker: true });
  });

  await test.step('GET /opsapi/logs/items?size=200 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, `/opsapi/logs/items?size=${params.쪽크기}`);
    await verify('아이템 흐름 기록 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    await verify('items 가 200건 반환된다', Array.isArray(값.items) ? 값.items.length : -1, expected.건수);
  });
});
