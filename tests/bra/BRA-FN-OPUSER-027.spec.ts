import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글자, 본문읽기, 제재걸기, 제재모두풀기 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-027',
  name: 'POST /opsapi/users/{id}/sanctions 를 201자 사유로 호출 시 "INVALID" 코드의 400 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '일회용 계정 가입 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    사유글자수: z.number().int().describe('제재 사유 글자 수 — 201~1000 이면 같은 결과').default(201),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
    오류코드: z.string().describe('오류 코드').default('INVALID'),
  }),
});

test(spec, async ({ request, admin, params, expected }) => {
  let 계정: 일회용계정 | undefined;
  try {
    await test.step('일회용 계정 가입', async () => {
      계정 = await 일회용계정만들기(request, admin);
      await verify('일회용 계정 번호가 조회된다', 계정.계정번호 > 0, true, { blocker: true });
    });

    await test.step('POST /opsapi/users/{id}/sanctions 를 201자 사유로 호출', async () => {
      const 응답 = await 제재걸기(admin, 계정?.계정번호 ?? -1, { type: 'SUSPEND', reason: 글자(params.사유글자수) });
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('제재 응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
      const 오류 = await verify('오류 코드가 INVALID 로 반환된다', 값.code, expected.오류코드);
      await verify('"INVALID" 코드의 400 응답이 반환된다', 코드 && 오류, true);
    });
  } finally {
    if (계정 !== undefined) await 제재모두풀기(admin, 계정.계정번호);
  }
});
