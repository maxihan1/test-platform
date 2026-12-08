import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 공지만들기, 공지지우기, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-001',
  name: 'POST /opsapi/notices 를 공백만 든 제목으로 호출 시 본문이 code · message 칸의 JSON 으로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
  }),
});

test(spec, async ({ admin, expected }) => {
  let 번호 = -1;
  try {
    await test.step('POST /opsapi/notices 를 공백만 든 제목으로 호출', async () => {
      const 응답 = await 공지만들기(admin, QA공지본문({ title: '   ' }));
      const 값 = await 본문읽기(응답);
      if (응답.status() === 200) 번호 = Number(값.id ?? -1);
      await verify('공지 만들기 응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
      const 코드 = await verify('본문의 code 칸이 글로 반환된다', typeof 값.code, 'string');
      const 문구 = await verify('본문의 message 칸이 글로 반환된다', typeof 값.message, 'string');
      await verify('본문이 code · message 칸의 JSON 으로 반환된다', 코드 && 문구, true);
    });
  } finally {
    await 공지지우기(admin, 번호);
  }
});
