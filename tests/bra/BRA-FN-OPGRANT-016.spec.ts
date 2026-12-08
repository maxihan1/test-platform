import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-016',
  name: 'GET /opsapi/logs/items 호출 시 아이템 흐름 기록이 최신순으로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/logs/items 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, '/opsapi/logs/items');
    const 시각들 = ((값.items ?? []) as Record<string, unknown>[]).map((x) => new Date(String(x.at)).getTime());
    await verify('아이템 흐름 기록 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    const 여럿 = await verify('아이템 흐름 기록 items 가 2건 이상 반환된다', 시각들.length >= 2, true);
    const 차례 = 시각들.every((t, i) => i === 0 || (시각들[i - 1] ?? 0) >= t);
    await verify('아이템 흐름 기록이 최신순으로 반환된다', 여럿 && 차례, true);
  });
});
