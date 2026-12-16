import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기, 서버기준시각, 점검되돌리기, 점검설정쓰기, 점검설정읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPMAINT-008',
  name: 'PUT /opsapi/maintenance 를 시작보다 앞인 endsAt 으로 호출 시 "INVALID" 코드의 400 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
    오류코드: z.string().describe('오류 코드').default('INVALID'),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 앞설정: Record<string, unknown> = {};
  try {
    await test.step('앞 점검 설정 받아 두기', async () => {
      앞설정 = await 점검설정읽기(admin);
      await verify('앞 점검 설정이 조회된다', 앞설정.id !== undefined, true, { blocker: true });
    });

    await test.step('PUT /opsapi/maintenance 를 시작보다 앞인 endsAt 으로 호출', async () => {
      const 응답 = await 점검설정쓰기(admin, {
        enabled: false,
        message: '[QA] 점검 시각 확인',
        startsAt: await 서버기준시각(request, 1440),
        endsAt: await 서버기준시각(request, 1380),
        allowedAccountIds: [],
      });
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('점검 설정 응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
      const 오류 = await verify('오류 코드가 INVALID 로 반환된다', 값.code, expected.오류코드);
      await verify('"INVALID" 코드의 400 응답이 반환된다', 코드 && 오류, true);
    });
  } finally {
    if (앞설정.id !== undefined) await 점검되돌리기(admin, 앞설정);
  }
});
