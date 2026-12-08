import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공지만들기, 공지지우기, 꼬리표, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-018',
  name: 'POST /opsapi/notices 를 enabled 없이 호출 시 enabled 가 false 로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  let 번호 = -1;
  try {
    await test.step('POST /opsapi/notices 를 enabled 없이 호출', async () => {
      const 응답 = await 공지만들기(admin, { title: `[QA] 공지 ${꼬리표()}`, body: '[QA] 자동 시험 공지' });
      const 값 = await 본문읽기(응답);
      번호 = Number(값.id ?? -1);
      await verify('공지 만들기 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      await verify('enabled 가 false 로 반환된다', 값.enabled, false);
    });
  } finally {
    await 공지지우기(admin, 번호);
  }
});
