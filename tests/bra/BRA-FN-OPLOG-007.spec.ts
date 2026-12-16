import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPLOG-007',
  name: 'GET /opsapi/logs/audit?size=200 호출 시 모든 작업 기록의 area 가 AUTH · SANCTION · GRANT · NOTICE · MAINTENANCE 가운데 하나로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/logs/audit?size=200 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, '/opsapi/logs/audit?size=200');
    const 허용 = ['AUTH', 'SANCTION', 'GRANT', 'NOTICE', 'MAINTENANCE'];
    const 값들 = ((값.items ?? []) as Record<string, unknown>[]).map((x) => String(x.area));
    await verify('작업 기록 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    const 있음 = await verify('작업 기록 items 가 1건 이상 반환된다', 값들.length > 0, true);
    await verify('모든 작업 기록의 area 가 AUTH · SANCTION · GRANT · NOTICE · MAINTENANCE 가운데 하나로 반환된다', 있음 && 값들.every((v) => 허용.includes(v)), true);
  });
});
