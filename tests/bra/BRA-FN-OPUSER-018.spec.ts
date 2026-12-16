import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { JSON읽기, 계정캐릭터찾기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-018',
  name: 'GET /opsapi/characters 를 두 번째 플레이어 캐릭터 번호로 호출 시 두 번째 플레이어 캐릭터가 반환된다',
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
  let 캐릭터 = { 번호: -1, 이름: '' };

  await test.step('두 번째 플레이어 캐릭터 번호 조회', async () => {
    캐릭터 = await 계정캐릭터찾기(admin, params.p2Id ?? '');
    await verify('두 번째 플레이어 캐릭터 번호가 조회된다', 캐릭터.번호 > 0 && 캐릭터.이름 !== '', true, { blocker: true });
  });

  await test.step('GET /opsapi/characters 를 두 번째 플레이어 캐릭터 번호로 호출', async () => {
    const 응답 = await admin.get(`/opsapi/characters?q=${String(캐릭터.번호)}`);
    const 목록 = await JSON읽기(응답);
    const 이름들 = Array.isArray(목록) ? 목록.map((c) => String((c as Record<string, unknown>).name ?? '')) : [];
    await verify('캐릭터 검색 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    await verify('두 번째 플레이어 캐릭터가 반환된다', 이름들.includes(캐릭터.이름), true);
  });
});
