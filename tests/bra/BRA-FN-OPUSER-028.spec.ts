import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기, 서버기준시각, 제재걸기, 제재모두풀기 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-028',
  name: 'POST /opsapi/users/{id}/sanctions 를 지금보다 앞인 endsAt 으로 호출 시 "INVALID" 코드의 400 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '일회용 계정 가입 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
    오류코드: z.string().describe('오류 코드').default('INVALID'),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 계정: 일회용계정 | undefined;
  try {
    await test.step('일회용 계정 가입', async () => {
      계정 = await 일회용계정만들기(request, admin);
      await verify('일회용 계정 번호가 조회된다', 계정.계정번호 > 0, true, { blocker: true });
    });

    await test.step('POST /opsapi/users/{id}/sanctions 를 지금보다 앞인 endsAt 으로 호출', async () => {
      const 끝 = await 서버기준시각(request, -60);
      const 응답 = await 제재걸기(admin, 계정?.계정번호 ?? -1, { type: 'SUSPEND', reason: '[QA] 지난 끝 시각', endsAt: 끝 });
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('제재 응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
      const 오류 = await verify('오류 코드가 INVALID 로 반환된다', 값.code, expected.오류코드);
      await verify('"INVALID" 코드의 400 응답이 반환된다', 코드 && 오류, true);
    });
  } finally {
    if (계정 !== undefined) await 제재모두풀기(admin, 계정.계정번호);
  }
});
