import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 꼬리표, 본문읽기, 서버기준시각, 점검되돌리기, 점검설정쓰기, 점검설정읽기, 허용계정번호들 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPMAINT-002',
  name: 'PUT /opsapi/maintenance 로 내일 시작하는 점검 켜기 시 보낸 문구와 enabled true 가 든 점검 설정이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 앞설정: Record<string, unknown> = {};
  try {
    await test.step('앞 점검 설정 받아 두기', async () => {
      앞설정 = await 점검설정읽기(admin);
      await verify('앞 점검 설정이 조회된다', 앞설정.id !== undefined, true, { blocker: true });
    });

    await test.step('PUT /opsapi/maintenance 로 내일 시작하는 점검 켜기', async () => {
      const 문구 = `[QA] 점검 예고 ${꼬리표()}`;
      const 응답 = await 점검설정쓰기(admin, {
        enabled: true,
        message: 문구,
        startsAt: await 서버기준시각(request, 1440),
        endsAt: await 서버기준시각(request, 1500),
        allowedAccountIds: 허용계정번호들(앞설정),
      });
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('점검 설정 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 보낸문구 = await verify('점검 설정 응답의 message 가 보낸 문구로 반환된다', 값.message, 문구);
      const 켜짐 = await verify('점검 설정 응답의 enabled 가 true 로 반환된다', 값.enabled, true);
      const 뒤 = await 점검설정읽기(admin);
      const 뒤문구 = await verify('뒤따른 점검 설정 조회의 message 가 보낸 문구로 반환된다', 뒤.message, 문구);
      const 뒤켜짐 = await verify('뒤따른 점검 설정 조회의 enabled 가 true 로 반환된다', 뒤.enabled, true);
      await verify('보낸 문구와 enabled true 가 든 점검 설정이 반환된다', 코드 && 보낸문구 && 켜짐 && 뒤문구 && 뒤켜짐, true);
    });
  } finally {
    if (앞설정.id !== undefined) await 점검되돌리기(admin, 앞설정);
  }
});
