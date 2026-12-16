import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 공지만들기, 공지지우기, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-002',
  name: 'POST /opsapi/notices 로 "[QA]" 공지 생성 시 createdAt 이 Z 로 끝나는 시각으로 반환된다',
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
    await test.step('POST /opsapi/notices 로 "[QA]" 공지 생성', async () => {
      const 응답 = await 공지만들기(admin, QA공지본문());
      const 값 = await 본문읽기(응답);
      번호 = Number(값.id ?? -1);
      await verify('공지 만들기 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      await verify('createdAt 이 Z 로 끝나는 시각으로 반환된다', /Z$/.test(String(값.createdAt ?? '')), true);
    });
  } finally {
    await 공지지우기(admin, 번호);
  }
});
