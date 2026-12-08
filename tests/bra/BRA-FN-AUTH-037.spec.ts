import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임로그인, 점검되돌리기, 점검설정쓰기, 점검설정읽기, 점검허용번호들 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-037',
  name: '점검 중 허용 목록 안 일회용 계정으로 POST /api/login 호출 시 응답 코드가 200 으로 반환된다',
  apiDoc: 2,
  precondition: ['점검 켜짐 상태', '일회용 계정이 점검 허용 목록 안'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  const 앞설정 = await 점검설정읽기(admin);
  let 계정: 일회용계정 | undefined;
  try {
    await test.step('일회용 계정 가입', async () => {
      계정 = await 일회용계정만들기(request, admin);
      await verify('일회용 계정이 가입된다', 계정.계정번호 > 0, true, { blocker: true });
    });

    await test.step('일회용 계정을 넣은 허용 목록으로 점검 켜기', async () => {
      const 응답 = await 점검설정쓰기(admin, {
        enabled: true,
        message: '[QA] 점검',
        startsAt: null,
        endsAt: null,
        allowedAccountIds: await 점검허용번호들(admin, 앞설정, 계정 === undefined ? [] : [계정.계정번호]),
      });
      await verify('점검이 켜진다', 응답.status(), 200, { blocker: true });
    });

    await test.step('POST /api/login 을 맞는 비밀번호로 호출', async () => {
      const 응답 = await 게임로그인(request, 계정?.아이디 ?? '', 계정?.비밀번호 ?? '');
      await verify('응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    });
  } finally {
    await 점검되돌리기(admin, 앞설정);
  }
});
