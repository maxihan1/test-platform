import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글자, 본문읽기, 제재걸기, 제재모두풀기, 제재풀기 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-034',
  name: 'POST /opsapi/sanctions/{id}/release 를 201자 사유로 호출 시 "INVALID" 코드의 400 응답이 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '일회용 계정 정지 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    해제사유글자수: z.number().int().describe('해제 사유 글자 수 — 201~1000 이면 같은 결과').default(201),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(400),
    오류코드: z.string().describe('오류 코드').default('INVALID'),
  }),
});

test(spec, async ({ request, admin, params, expected }) => {
  let 계정: 일회용계정 | undefined;
  let 제재번호 = -1;
  try {
    await test.step('일회용 계정 가입 후 정지 제재 걸기', async () => {
      계정 = await 일회용계정만들기(request, admin);
      const 제재 = await 제재걸기(admin, 계정.계정번호, { type: 'SUSPEND', reason: '[QA] 해제 사유 길이 확인' });
      제재번호 = Number((await 본문읽기(제재)).id ?? -1);
      await verify('일회용 계정에 정지 제재가 걸린다', 제재.status(), 200, { blocker: true });
    });

    await test.step('POST /opsapi/sanctions/{id}/release 를 201자 사유로 호출', async () => {
      const 응답 = await 제재풀기(admin, 제재번호, 글자(params.해제사유글자수));
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('해제 응답 코드가 400 으로 반환된다', 응답.status(), expected.응답코드);
      const 오류 = await verify('오류 코드가 INVALID 로 반환된다', 값.code, expected.오류코드);
      await verify('"INVALID" 코드의 400 응답이 반환된다', 코드 && 오류, true);
    });
  } finally {
    if (계정 !== undefined) await 제재모두풀기(admin, 계정.계정번호);
  }
});
