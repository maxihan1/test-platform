import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { JSON읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-001',
  name: 'GET /opsapi/items/known 호출 시 아이템 이름 문자열 배열이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  await test.step('GET /opsapi/items/known 호출', async () => {
    const 응답 = await admin.get('/opsapi/items/known');
    const 목록 = await JSON읽기(응답);
    await verify('아이템 이름 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    const 배열 = await verify('아이템 이름 응답이 배열로 반환된다', Array.isArray(목록), true);
    const 글 = await verify('아이템 이름 응답의 모든 원소가 문자열로 반환된다', Array.isArray(목록) && 목록.every((x) => typeof x === 'string'), true);
    await verify('아이템 이름 문자열 배열이 반환된다', 배열 && 글, true);
  });
});
