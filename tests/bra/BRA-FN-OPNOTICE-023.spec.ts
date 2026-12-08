import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 공지지우기, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-023',
  name: 'POST /opsapi/notices 를 토큰 없이 호출 시 응답 코드가 401 로 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 번호 = -1;
  try {
    await test.step('POST /opsapi/notices 를 토큰 없이 호출', async () => {
      const 응답 = await request.post('/opsapi/notices', { data: QA공지본문() });
      if (응답.status() === 200) 번호 = Number((await 본문읽기(응답)).id ?? -1);
      await verify('응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    });
  } finally {
    await 공지지우기(admin, 번호);
  }
});
