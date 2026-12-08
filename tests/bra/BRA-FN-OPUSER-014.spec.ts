import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기, 목록조회 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-014',
  name: 'GET /opsapi/users/{id} 를 두 번째 플레이어 계정 번호로 호출 시 userName 이 두 번째 플레이어 아이디이고 characters · sanctions 가 든 200 응답이 반환된다',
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
  let 계정번호 = -1;

  await test.step('두 번째 플레이어 계정 번호 조회', async () => {
    계정번호 = await 계정번호찾기(admin, params.p2Id ?? '');
    await verify('두 번째 플레이어 계정 번호가 조회된다', 계정번호 > 0, true, { blocker: true });
  });

  await test.step('GET /opsapi/users/{id} 를 두 번째 플레이어 계정 번호로 호출', async () => {
    const { 상태, 값 } = await 목록조회(admin, `/opsapi/users/${계정번호}`);
    const 코드 = await verify('계정 상세 응답 코드가 200 으로 반환된다', 상태, expected.응답코드);
    const 아이디 = await verify('userName 이 두 번째 플레이어 아이디로 반환된다', String(값.userName ?? '').toLowerCase(), (params.p2Id ?? '').toLowerCase());
    const 캐릭터 = await verify('characters 가 배열로 반환된다', Array.isArray(값.characters), true);
    const 제재 = await verify('sanctions 가 배열로 반환된다', Array.isArray(값.sanctions), true);
    await verify('userName 이 두 번째 플레이어 아이디이고 characters · sanctions 가 든 200 응답이 반환된다', 코드 && 아이디 && 캐릭터 && 제재, true);
  });
});
