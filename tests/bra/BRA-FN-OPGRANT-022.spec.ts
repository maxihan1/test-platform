import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA지급본문, 본문읽기, 지급하기, 지급회수, 계정캐릭터찾기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPGRANT-022',
  name: 'POST /opsapi/grants/{id}/recall 을 빈 사유로 호출 시 "INVALID" 코드와 한국어 문구가 든 400 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '두 번째 플레이어 캐릭터에 지급 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    p2Id: z.string().describe('두 번째 플레이어 아이디 — 지급은 이 계정의 첫 캐릭터가 받는다').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
    오류코드: z.string().describe('오류 코드').default('INVALID'),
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

    await test.step('POST /opsapi/grants/{id}/recall 을 빈 사유로 호출', async () => {
      const 응답 = await 지급회수(admin, 지급번호, '');
      const 값: Record<string, unknown> = 응답 === null ? {} : await 본문읽기(응답);
      const 코드 = await verify('회수 응답 코드가 400 으로 반환된다', 응답?.status(), expected.응답코드);
      const 오류 = await verify('오류 코드가 INVALID 로 반환된다', 값.code, expected.오류코드);
      const 문구 = await verify('오류 message 에 한국어가 반환된다', /[가-힣]/.test(String(값.message ?? '')), true);
      await verify('"INVALID" 코드와 한국어 문구가 든 400 응답이 반환된다', 코드 && 오류 && 문구, true);
    });
  } finally {
    await 지급회수(admin, 지급번호);
  }
});
