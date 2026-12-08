import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 점검되돌리기, 점검설정쓰기, 점검설정읽기, 허용계정번호들 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPMAINT-009',
  name: 'PUT /opsapi/maintenance 를 없는 계정 번호 999999 가 든 allowedAccountIds 로 호출 시 999999 가 허용 목록에 저장된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ admin, expected }) => {
  let 앞설정: Record<string, unknown> = {};
  try {
    await test.step('앞 점검 설정 받아 두기', async () => {
      앞설정 = await 점검설정읽기(admin);
      await verify('앞 점검 설정이 조회된다', 앞설정.id !== undefined, true, { blocker: true });
    });

    await test.step('PUT /opsapi/maintenance 를 없는 계정 번호 999999 가 든 allowedAccountIds 로 호출', async () => {
      const 응답 = await 점검설정쓰기(admin, { enabled: false, message: '[QA] 없는 계정 허용', startsAt: null, endsAt: null, allowedAccountIds: [999999] });
      await verify('점검 설정 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 뒤설정 = await 점검설정읽기(admin);
      await verify('999999 가 허용 목록에 저장된다', 허용계정번호들(뒤설정).includes(999999), true);
    });
  } finally {
    if (앞설정.id !== undefined) await 점검되돌리기(admin, 앞설정);
  }
});
