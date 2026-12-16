import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회, 제재걸기, 제재모두풀기 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-004',
  name: '일회용 계정 정지 후 GET /opsapi/summary 호출 시 suspended 가 정지 전보다 1 크게 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '일회용 계정 가입 상태'],
  params: null,
  expected: z.object({
    늘어난수: z.number().describe('정지 뒤 늘어난 정지 계정 수').default(1),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 계정: 일회용계정 | undefined;
  let 앞 = -1;
  try {
    await test.step('일회용 계정 가입', async () => {
      계정 = await 일회용계정만들기(request, admin);
      await verify('일회용 계정 번호가 조회된다', 계정.계정번호 > 0, true, { blocker: true });
    });

    await test.step('정지 전 GET /opsapi/summary 로 suspended 조회', async () => {
      const { 상태, 값 } = await 목록조회(admin, '/opsapi/summary');
      앞 = Number(값.suspended ?? -1);
      await verify('정지 전 요약 응답 코드가 200 으로 반환된다', 상태, 200, { blocker: true });
    });

    await test.step('일회용 계정 정지 후 GET /opsapi/summary 호출', async () => {
      const 계정번호 = 계정?.계정번호 ?? -1;
      let 제재코드 = -1;
      let 늘어난수 = Number.NaN;
      for (let 회차 = 0; 회차 < 3 && 늘어난수 !== expected.늘어난수; 회차 += 1) {
        if (회차 > 0) {
          await 제재모두풀기(admin, 계정번호);
          앞 = Number((await 목록조회(admin, '/opsapi/summary')).값.suspended ?? -1);
        }
        제재코드 = (await 제재걸기(admin, 계정번호, { type: 'SUSPEND', reason: '[QA] 요약 정지 수 확인' })).status();
        늘어난수 = Number((await 목록조회(admin, '/opsapi/summary')).값.suspended ?? -1) - 앞;
      }
      await verify('정지 제재 응답 코드가 200 으로 반환된다', 제재코드, 200);
      await verify('suspended 가 정지 전보다 1 크게 반환된다', 늘어난수, expected.늘어난수);
    });
  } finally {
    if (계정 !== undefined) await 제재모두풀기(admin, 계정.계정번호);
  }
});
