import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 공지만들기, 공지지우기, 본문읽기, 서버시각 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-016',
  name: 'POST /opsapi/notices 를 startsAt 없이 호출 시 startsAt 이 호출 전후 서버 시각 사이로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 번호 = -1;
  try {
    await test.step('POST /opsapi/notices 를 startsAt 없이 호출', async () => {
      const 앞 = (await 서버시각(request)).getTime();
      const 응답 = await 공지만들기(admin, QA공지본문());
      const 뒤 = (await 서버시각(request)).getTime();
      const 값 = await 본문읽기(응답);
      번호 = Number(값.id ?? -1);
      const 시작 = new Date(String(값.startsAt ?? '')).getTime();
      await verify('공지 만들기 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      await verify('startsAt 이 호출 전후 서버 시각 사이로 반환된다', 시작 >= 앞 - 2000 && 시작 <= 뒤 + 2000, true);
    });
  } finally {
    await 공지지우기(admin, 번호);
  }
});
