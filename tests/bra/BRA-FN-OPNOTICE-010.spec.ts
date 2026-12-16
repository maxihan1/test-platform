import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA공지본문, 글자, 공지만들기, 공지지우기, 본문읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPNOTICE-010',
  name: 'POST /opsapi/notices 를 61자 제목으로 호출 시 "INVALID" 코드의 400 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    제목글자수: z.number().int().describe('공지 제목 글자 수 — 61~200 이면 같은 결과').default(61),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
    오류코드: z.string().describe('오류 코드').default('INVALID'),
  }),
});

test(spec, async ({ admin, params, expected }) => {
  let 번호 = -1;
  try {
    await test.step('POST /opsapi/notices 를 61자 제목으로 호출', async () => {
      const 글자수 = params.제목글자수;
      const 제목 = 글자수 >= 4 ? `[QA]${글자(글자수 - 4)}` : 글자(글자수, 'Q');
      const 응답 = await 공지만들기(admin, QA공지본문({ title: 제목, body: '[QA] 시험' }));
      const 값 = await 본문읽기(응답);
      if (응답.status() === 200) 번호 = Number(값.id ?? -1);
      const 코드 = await verify('공지 만들기 응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
      const 오류 = await verify('오류 코드가 INVALID 로 반환된다', 값.code, expected.오류코드);
      await verify('"INVALID" 코드의 400 응답이 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 공지지우기(admin, 번호);
  }
});
