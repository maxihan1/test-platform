import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { JSON읽기, QA지급본문, 계정캐릭터찾기, 본문읽기, 지급하기, 지급회수 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-002',
  name: 'GET /opsapi/items/known 호출 시 "System Currency Loot Item" 이 목록에 노출되지 않는다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '두 번째 플레이어 캐릭터에 골드 지급 상태'],
  params: z.object({
    p2Id: z.string().describe('두 번째 플레이어 아이디 — 지급은 이 계정의 첫 캐릭터가 받는다').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    재화아이템: z.string().describe('목록에서 빠져야 할 재화 아이템 이름').default('System Currency Loot Item'),
  }),
});

test(spec, async ({ admin, params, expected }) => {
  let 캐릭터 = -1;
  let 지급번호 = -1;
  try {
    await test.step('받는 캐릭터 번호 조회', async () => {
      캐릭터 = (await 계정캐릭터찾기(admin, params.p2Id ?? '')).번호;
      await verify('받는 캐릭터 번호가 조회된다', 캐릭터 > 0, true, { blocker: true });
    });

    await test.step('두 번째 플레이어 캐릭터에 10 골드 지급', async () => {
      const 응답 = await 지급하기(admin, QA지급본문(캐릭터, { items: [], currencyAmount: 10 }));
      지급번호 = Number((await 본문읽기(응답)).id ?? -1);
      await verify('골드 지급 응답 코드가 200 으로 반환된다', 응답.status(), 200, { blocker: true });
    });

    await test.step('GET /opsapi/items/known 호출', async () => {
      const 응답 = await admin.get('/opsapi/items/known');
      const 목록 = await JSON읽기(응답);
      await verify('아이템 이름 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 배열 = await verify('아이템 이름 응답이 배열로 반환된다', Array.isArray(목록), true);
      const 없음 = Array.isArray(목록) && !목록.includes(expected.재화아이템);
      await verify('"System Currency Loot Item" 이 목록에 노출되지 않는다', 배열 && 없음, true);
    });
  } finally {
    await 지급회수(admin, 지급번호);
  }
});
