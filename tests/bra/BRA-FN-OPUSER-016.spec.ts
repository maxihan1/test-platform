import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기, 제재걸기, 제재모두풀기 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-016',
  name: 'endsAt 없이 정지 제재 걸기 시 endsAt 이 null 인 제재가 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '일회용 계정 가입 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 계정: 일회용계정 | undefined;
  try {
    await test.step('일회용 계정 가입', async () => {
      계정 = await 일회용계정만들기(request, admin);
      await verify('일회용 계정 번호가 조회된다', 계정.계정번호 > 0, true, { blocker: true });
    });

    await test.step('endsAt 없이 정지 제재 걸기', async () => {
      const 응답 = await 제재걸기(admin, 계정?.계정번호 ?? -1, { type: 'SUSPEND', reason: '[QA] 끝 시각 없는 정지' });
      const 값 = await 본문읽기(응답);
      await verify('제재 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      await verify('endsAt 이 null 인 제재가 반환된다', 값.endsAt, null);
    });
  } finally {
    if (계정 !== undefined) await 제재모두풀기(admin, 계정.계정번호);
  }
});
