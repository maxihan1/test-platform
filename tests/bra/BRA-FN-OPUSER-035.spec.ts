import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기, 제재걸기, 제재모두풀기, 제재풀기 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-035',
  name: 'POST /opsapi/sanctions/{id}/release 로 풀린 제재 다시 풀기 시 "NOT_ACTIVE" 코드의 409 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '일회용 계정의 제재가 풀린 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(409),
    오류코드: z.string().describe('오류 코드').default('NOT_ACTIVE'),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 계정: 일회용계정 | undefined;
  let 제재번호 = -1;
  try {
    await test.step('일회용 계정 가입 후 정지 제재 걸기', async () => {
      계정 = await 일회용계정만들기(request, admin);
      const 제재 = await 제재걸기(admin, 계정.계정번호, { type: 'SUSPEND', reason: '[QA] 다시 풀기 확인용 정지' });
      제재번호 = Number((await 본문읽기(제재)).id ?? -1);
      await verify('일회용 계정에 정지 제재가 걸린다', 제재.status(), 200, { blocker: true });
    });

    await test.step('정지 제재 풀기', async () => {
      const 응답 = await 제재풀기(admin, 제재번호, '[QA] 첫 해제');
      await verify('첫 해제 응답 코드가 200 으로 반환된다', 응답.status(), 200, { blocker: true });
    });

    await test.step('POST /opsapi/sanctions/{id}/release 로 풀린 제재 다시 풀기', async () => {
      const 응답 = await 제재풀기(admin, 제재번호, '[QA] 두 번째 해제');
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('해제 응답 코드가 409 로 반환된다', 응답.status(), expected.응답코드);
      const 오류 = await verify('오류 코드가 NOT_ACTIVE 로 반환된다', 값.code, expected.오류코드);
      await verify('"NOT_ACTIVE" 코드의 409 응답이 반환된다', 코드 && 오류, true);
    });
  } finally {
    if (계정 !== undefined) await 제재모두풀기(admin, 계정.계정번호);
  }
});
