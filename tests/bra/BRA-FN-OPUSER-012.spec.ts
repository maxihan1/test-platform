import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-012',
  name: 'GET /opsapi/users?page=0 호출 시 page=1 과 같은 계정 목록이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

async function 번호목록(admin: Parameters<typeof 목록조회>[0], 쪽: number): Promise<{ 상태: number; 번호들: string }> {
  const { 상태, 값 } = await 목록조회(admin, `/opsapi/users?page=${쪽}&size=5`);
  return { 상태, 번호들: ((값.items ?? []) as Record<string, unknown>[]).map((u) => String(u.id)).join(',') };
}

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/users?page=0 호출', async () => {
    let 첫쪽 = await 번호목록(admin, 1);
    let 영쪽 = await 번호목록(admin, 0);
    for (let 횟수 = 0; 횟수 < 3; 횟수 += 1) {
      const 뒤첫쪽 = await 번호목록(admin, 1);
      if (뒤첫쪽.번호들 === 첫쪽.번호들) break;
      첫쪽 = 뒤첫쪽;
      영쪽 = await 번호목록(admin, 0);
    }
    await verify('page=0 응답 코드가 200 으로 반환된다', 영쪽.상태, expected.응답코드);
    await verify('page=1 계정 목록이 1건 이상 반환된다', 첫쪽.번호들 !== '', true);
    await verify('page=1 과 같은 계정 목록이 반환된다', 영쪽.번호들, 첫쪽.번호들);
  });
});
