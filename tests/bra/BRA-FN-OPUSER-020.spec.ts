import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { JSON읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-020',
  name: 'GET /opsapi/characters?q= 호출 시 캐릭터가 이름 순으로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/characters?q= 호출', async () => {
    const 응답 = await admin.get('/opsapi/characters?q=');
    const 목록 = await JSON읽기(응답);
    const 이름들 = Array.isArray(목록) ? 목록.map((c) => String((c as Record<string, unknown>).name ?? '')) : [];
    await verify('캐릭터 검색 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    await verify('캐릭터가 2명 이상 반환된다', 이름들.length >= 2, true);
    const 이름순 = 이름들.every((이름, 자리) => 자리 === 0 || (이름들[자리 - 1] ?? '').localeCompare(이름) <= 0);
    await verify('캐릭터가 이름 순으로 반환된다', 이름순, true);
  });
});
