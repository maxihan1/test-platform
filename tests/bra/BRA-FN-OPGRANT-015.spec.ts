import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA지급본문, 본문읽기, 지급건찾기, 지급하기, 지급회수, 계정캐릭터찾기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-015',
  name: 'POST /opsapi/grants/{id}/recall 로 안 가져간 지급 회수 시 recalled 가 1 로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '두 번째 플레이어 캐릭터에 지급 상태'],
  params: z.object({
    p2Id: z.string().describe('두 번째 플레이어 아이디 — 지급은 이 계정의 첫 캐릭터가 받는다').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    회수사유: z.string().describe('회수 사유 — 1~200자면 같은 결과').default('[QA] 안 가져간 지급 회수'),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    회수우편수: z.number().describe('통째로 회수한 우편 수').default(1),
    우편상태: z.string().describe('회수 뒤 우편 상태').default('RECALLED'),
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

    await test.step('두 번째 플레이어 캐릭터에 체력 물약 1개 지급', async () => {
      const 응답 = await 지급하기(admin, QA지급본문(캐릭터));
      지급번호 = Number((await 본문읽기(응답)).id ?? -1);
      await verify('지급 응답 코드가 200 으로 반환된다', 응답.status(), 200, { blocker: true });
    });

    await test.step('POST /opsapi/grants/{id}/recall 로 안 가져간 지급 회수', async () => {
      const 응답 = await 지급회수(admin, 지급번호, params.회수사유);
      const 값: Record<string, unknown> = 응답 === null ? {} : await 본문읽기(응답);
      await verify('회수 응답 코드가 200 으로 반환된다', 응답?.status(), expected.응답코드);
      const 건 = await 지급건찾기(admin, 지급번호);
      await verify('지급 이력의 우편 상태가 RECALLED 로 반환된다', 건?.mails[0]?.status, expected.우편상태);
      if (응답?.status() === 200) 지급번호 = -1;
      await verify('recalled 가 1 로 반환된다', 값.recalled, expected.회수우편수);
    });
  } finally {
    await 지급회수(admin, 지급번호);
  }
});
