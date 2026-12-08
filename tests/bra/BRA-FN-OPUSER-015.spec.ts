import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록조회, 본문읽기, 제재걸기, 제재모두풀기 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-015',
  name: 'POST /opsapi/users/{id}/sanctions 로 정지 제재 걸기 시 type 이 SUSPEND 인 제재 한 건이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '일회용 계정 가입 상태'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    제재종류: z.string().describe('제재 종류').default('SUSPEND'),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 계정: 일회용계정 | undefined;
  try {
    await test.step('일회용 계정 가입', async () => {
      계정 = await 일회용계정만들기(request, admin);
      await verify('일회용 계정 번호가 조회된다', 계정.계정번호 > 0, true, { blocker: true });
    });

    await test.step('POST /opsapi/users/{id}/sanctions 로 정지 제재 걸기', async () => {
      const 응답 = await 제재걸기(admin, 계정?.계정번호 ?? -1, { type: 'SUSPEND', reason: '[QA] 정지 제재 확인' });
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('제재 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 종류 = await verify('제재 type 이 SUSPEND 로 반환된다', 값.type, expected.제재종류);
      await verify('type 이 SUSPEND 인 제재 한 건이 반환된다', 코드 && 종류, true);
    });

    await test.step('GET /opsapi/users/{id} 로 일회용 계정 조회', async () => {
      const { 값 } = await 목록조회(admin, `/opsapi/users/${계정?.계정번호 ?? -1}`);
      await verify('일회용 계정의 suspended 가 true 로 반환된다', 값.suspended, true);
    });
  } finally {
    if (계정 !== undefined) await 제재모두풀기(admin, 계정.계정번호);
  }
});
