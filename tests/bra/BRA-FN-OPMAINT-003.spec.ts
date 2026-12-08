import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기, 점검되돌리기, 점검설정쓰기, 점검설정읽기 } from './helpers/api.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPMAINT-003',
  name: 'PUT /opsapi/maintenance 로 allowedAccountIds [1, 2] 저장 시 allowedAccountIds 가 "1,2" 문자열로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    허용목록: z.string().describe('저장 뒤 허용 계정 번호 글').default('1,2'),
  }),
});

test(spec, async ({ admin, expected }) => {
  let 앞설정: Record<string, unknown> = {};
  try {
    await test.step('앞 점검 설정 받아 두기', async () => {
      앞설정 = await 점검설정읽기(admin);
      await verify('앞 점검 설정이 조회된다', 앞설정.id !== undefined, true, { blocker: true });
    });

    await test.step('PUT /opsapi/maintenance 로 allowedAccountIds [1, 2] 저장', async () => {
      const 응답 = await 점검설정쓰기(admin, { enabled: false, message: '[QA] 허용 목록 저장', startsAt: null, endsAt: null, allowedAccountIds: [1, 2] });
      const 값 = await 본문읽기(응답);
      await verify('점검 설정 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 뒤 = await 점검설정읽기(admin);
      await verify('뒤따른 점검 설정 조회의 allowedAccountIds 가 "1,2" 로 반환된다', 뒤.allowedAccountIds, expected.허용목록);
      await verify('allowedAccountIds 가 "1,2" 문자열로 반환된다', 값.allowedAccountIds, expected.허용목록);
    });
  } finally {
    if (앞설정.id !== undefined) await 점검되돌리기(admin, 앞설정);
  }
});
