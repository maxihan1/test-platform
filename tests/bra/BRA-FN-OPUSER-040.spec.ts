import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기, 제재걸기, 제재모두풀기 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-OPUSER-040',
  name: 'POST /opsapi/users/{id}/sanctions 로 채팅 금지 다시 걸기 시 409 응답의 code 가 "ALREADY_ACTIVE" 로 반환된다',
  apiDoc: 2,
  precondition: ['고정 운영 키 설정 상태', '일회용 계정 채팅 금지 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(409),
    오류코드: z.string().describe('오류 코드').default('ALREADY_ACTIVE'),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 계정: 일회용계정 | undefined;
  try {
    await test.step('일회용 계정 가입 후 채팅 금지 걸기', async () => {
      계정 = await 일회용계정만들기(request, admin);
      const 제재 = await 제재걸기(admin, 계정.계정번호, { type: 'CHAT_MUTE', reason: '[QA] 첫 채팅 금지' });
      await verify('일회용 계정에 채팅 금지가 걸린다', 제재.status(), 200, { blocker: true });
    });

    await test.step('POST /opsapi/users/{id}/sanctions 로 채팅 금지 다시 걸기', async () => {
      const 응답 = await 제재걸기(admin, 계정?.계정번호 ?? -1, { type: 'CHAT_MUTE', reason: '[QA] 두 번째 채팅 금지' });
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('제재 응답 코드가 409 로 반환된다', 응답.status(), expected.응답코드);
      const 오류 = await verify('오류 코드가 ALREADY_ACTIVE 로 반환된다', 값.code, expected.오류코드);
      await verify('409 응답의 code 가 "ALREADY_ACTIVE" 로 반환된다', 코드 && 오류, true);
    });
  } finally {
    if (계정 !== undefined) await 제재모두풀기(admin, 계정.계정번호);
  }
});
