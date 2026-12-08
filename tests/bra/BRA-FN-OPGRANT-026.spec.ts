import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA지급본문, 본문읽기, 지급하기, 지급회수 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-026',
  name: 'POST /opsapi/grants 를 받는 캐릭터 51명으로 호출 시 "INVALID" 코드의 400 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '서로 다른 캐릭터 51명'],
  techniques: ['경계값 분석'],
  held: '보류 — 지급을 받아도 되는 서로 다른 캐릭터 51명(캐릭터 만들기 API 는 가이드가 케이스에 못 쓰게 한 게임 서버 토큰이 필요하다)',
  params: z.object({
    캐릭터번호들: z.string().describe('받는 캐릭터 번호 — 지급을 받아도 되는 서로 다른 캐릭터 51명의 번호를 쉼표로 이은 글'),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
    오류코드: z.string().describe('오류 코드').default('INVALID'),
  }),
});

test(spec, async ({ admin, params, expected }) => {
  let 지급번호 = -1;
  try {
    await test.step('POST /opsapi/grants 를 받는 캐릭터 51명으로 호출', async () => {
      const 응답 = await 지급하기(admin, QA지급본문(0, { characterIds: params.캐릭터번호들.split(',').map((x) => Number(x.trim())) }));
      const 값 = await 본문읽기(응답);
      지급번호 = Number(값.id ?? -1);
      const 코드 = await verify('지급 응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
      const 오류 = await verify('오류 코드가 INVALID 로 반환된다', 값.code, expected.오류코드);
      await verify('"INVALID" 코드의 400 응답이 반환된다', 코드 && 오류, true);
    });
  } finally {
    await 지급회수(admin, 지급번호);
  }
});
