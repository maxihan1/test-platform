import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임로그인, 본문읽기, 제재걸기, 제재모두풀기 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-033',
  name: '정지된 일회용 계정으로 POST /api/login 호출 시 "SUSPENDED" 코드와 제재 사유가 든 403 응답이 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 정지 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    제재사유: z.string().describe('정지 제재 사유 — 1~200자면 같은 결과').default('[QA] 로그인 정지 확인'),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(403),
    오류코드: z.string().describe('오류 코드').default('SUSPENDED'),
  }),
});

test(spec, async ({ request, admin, params, expected }) => {
  let 계정: 일회용계정 | undefined;
  try {
    await test.step('일회용 계정 가입 후 정지 제재 걸기', async () => {
      계정 = await 일회용계정만들기(request, admin);
      const 제재 = await 제재걸기(admin, 계정.계정번호, { type: 'SUSPEND', reason: params.제재사유 });
      await verify('일회용 계정에 정지 제재가 걸린다', 제재.status(), 200, { blocker: true });
    });

    await test.step('POST /api/login 을 맞는 비밀번호로 호출', async () => {
      const 응답 = await 게임로그인(request, 계정?.아이디 ?? '', 계정?.비밀번호 ?? '');
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('로그인 응답 코드가 403 으로 반환된다', 응답.status(), expected.응답코드);
      const 오류 = await verify('오류 코드가 SUSPENDED 로 반환된다', 값.code, expected.오류코드);
      const 사유 = await verify('message 에 제재 사유가 반환된다', 값.message, params.제재사유);
      await verify('끝 시각 없는 정지의 until 이 null 로 반환된다', 값.until, null);
      await verify('"SUSPENDED" 코드와 제재 사유가 든 403 응답이 반환된다', 코드 && 오류 && 사유, true);
    });
  } finally {
    if (계정 !== undefined) await 제재모두풀기(admin, 계정.계정번호);
  }
});
