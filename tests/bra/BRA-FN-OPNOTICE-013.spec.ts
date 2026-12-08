import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 글자, 공지만들기, 공지지우기, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-013',
  name: 'POST /opsapi/notices 를 1,000자 내용으로 호출 시 응답 코드가 200 으로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    내용글자수: z.number().int().describe('공지 내용 글자 수 — 1~1000 이면 같은 결과').default(1000),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, params, expected }) => {
  let 번호 = -1;
  try {
    await test.step('POST /opsapi/notices 를 1,000자 내용으로 호출', async () => {
      const 응답 = await 공지만들기(admin, QA공지본문({ body: 글자(params.내용글자수) }));
      const 값 = await 본문읽기(응답);
      if (응답.status() === 200) 번호 = Number(값.id ?? -1);
      await verify('응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    });
  } finally {
    await 공지지우기(admin, 번호);
  }
});
