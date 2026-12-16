import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-006',
  name: 'GET /opsapi/users 호출 시 items 가 계정 번호가 큰 것부터 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/users 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, '/opsapi/users');
    const 번호들 = ((값.items ?? []) as Record<string, unknown>[]).map((u) => Number(u.id));
    await verify('계정 목록 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    await verify('계정 목록이 2건 이상 반환된다', 번호들.length >= 2, true);
    const 내림차순 = 번호들.every((번호, 자리) => 자리 === 0 || (번호들[자리 - 1] ?? 0) > 번호);
    await verify('items 가 계정 번호가 큰 것부터 반환된다', 내림차순, true);
  });
});
