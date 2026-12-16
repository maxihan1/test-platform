import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임로그인, 본문읽기, 점검되돌리기, 점검설정쓰기, 점검설정읽기, 점검허용번호들 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-035',
  name: '점검 중 허용 목록 밖 일회용 계정으로 POST /api/login 호출 시 "MAINTENANCE" 코드와 점검 문구가 든 503 응답이 반환된다',
  apiDoc: 2,
  precondition: ['점검 켜짐 상태', '일회용 계정이 점검 허용 목록 밖'],
  techniques: ['동등 분할'],
  params: z.object({
    점검문구: z.string().describe('점검 안내 문구 — "[QA]" 로 시작하는 1~300자면 같은 결과').default('[QA] 점검 중입니다'),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(503),
    오류코드: z.string().describe('오류 코드').default('MAINTENANCE'),
  }),
});

test(spec, async ({ request, admin, params, expected }) => {
  const 앞설정 = await 점검설정읽기(admin);
  let 계정: 일회용계정 | undefined;
  try {
    await test.step('일회용 계정 가입', async () => {
      계정 = await 일회용계정만들기(request, admin);
      await verify('일회용 계정이 가입된다', 계정.계정번호 > 0, true, { blocker: true });
    });

    await test.step('일회용 계정을 뺀 허용 목록으로 점검 켜기', async () => {
      const 응답 = await 점검설정쓰기(admin, {
        enabled: true,
        message: params.점검문구,
        startsAt: null,
        endsAt: null,
        allowedAccountIds: await 점검허용번호들(admin, 앞설정),
      });
      await verify('점검이 켜진다', 응답.status(), 200, { blocker: true });
    });

    await test.step('POST /api/login 을 맞는 비밀번호로 호출', async () => {
      const 응답 = await 게임로그인(request, 계정?.아이디 ?? '', 계정?.비밀번호 ?? '');
      const 값 = await 본문읽기(응답);
      const 코드 = await verify('로그인 응답 코드가 503 으로 반환된다', 응답.status(), expected.응답코드);
      const 오류 = await verify('오류 코드가 MAINTENANCE 로 반환된다', 값.code, expected.오류코드);
      const 문구 = await verify('message 에 점검 문구가 반환된다', 값.message, params.점검문구);
      await verify('끝 시각 없는 점검의 until 이 null 로 반환된다', 값.until, null);
      await verify('"MAINTENANCE" 코드와 점검 문구가 든 503 응답이 반환된다', 코드 && 오류 && 문구, true);
    });
  } finally {
    await 점검되돌리기(admin, 앞설정);
  }
});
