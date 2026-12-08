import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-005',
  name: 'GET /opsapi/users 를 두 번째 플레이어 아이디로 검색 시 두 번째 플레이어 계정이 items 에 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: z.object({
    p2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, params, expected }) => {
  await test.step('GET /opsapi/users 를 두 번째 플레이어 아이디로 검색', async () => {
    const 아이디 = params.p2Id ?? '';
    const { 상태, 값 } = await 목록조회(admin, `/opsapi/users?q=${encodeURIComponent(아이디)}`);
    const 줄들 = (값.items ?? []) as Record<string, unknown>[];
    await verify('계정 검색 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    const 있음 = 줄들.some((u) => String(u.userName ?? '').toLowerCase() === 아이디.toLowerCase());
    await verify('두 번째 플레이어 계정이 items 에 반환된다', 아이디 !== '' && 있음, true);
  });
});
