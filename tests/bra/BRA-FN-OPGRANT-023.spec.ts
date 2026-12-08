import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA지급본문, 본문읽기, 지급하기, 지급회수 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-023',
  name: 'POST /opsapi/grants 를 받는 캐릭터 0명으로 호출 시 응답 코드가 400 으로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
  }),
});

test(spec, async ({ admin, expected }) => {
  let 지급번호 = -1;
  try {
    await test.step('POST /opsapi/grants 를 받는 캐릭터 0명으로 호출', async () => {
      const 응답 = await 지급하기(admin, QA지급본문(0, { characterIds: [] }));
      const 값 = await 본문읽기(응답);
      지급번호 = Number(값.id ?? -1);
      await verify('응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
    });
  } finally {
    await 지급회수(admin, 지급번호);
  }
});
