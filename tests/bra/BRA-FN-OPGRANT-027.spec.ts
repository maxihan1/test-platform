import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA지급본문, 본문읽기, 지급건찾기, 지급하기, 지급회수, 계정캐릭터찾기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-027',
  name: 'POST /opsapi/grants 를 두 번째 플레이어 캐릭터 번호 51개로 호출 시 우편 1통의 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: z.object({
    p2Id: z.string().describe('두 번째 플레이어 아이디 — 지급은 이 계정의 첫 캐릭터가 받는다').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    우편수: z.number().describe('지급 건의 우편 수').default(1),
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

    await test.step('POST /opsapi/grants 를 두 번째 플레이어 캐릭터 번호 51개로 호출', async () => {
      const 응답 = await 지급하기(admin, QA지급본문(캐릭터, { characterIds: Array.from({ length: 51 }, () => 캐릭터) }));
      지급번호 = Number((await 본문읽기(응답)).id ?? -1);
      const 코드 = await verify('지급 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 건 = await 지급건찾기(admin, 지급번호);
      const 통수 = await verify('지급 이력의 우편 수가 1 로 반환된다', 건?.mails.length, expected.우편수);
      await verify('우편 1통의 200 응답이 반환된다', 코드 && 통수, true);
    });
  } finally {
    await 지급회수(admin, 지급번호);
  }
});
