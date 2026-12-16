import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임로그인 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-028',
  name: 'POST /api/login 을 틀린 비밀번호로 호출 시 본문 없는 401 응답이 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 가입 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(401),
  }),
});

test(spec, async ({ request, admin, expected }) => {
  let 계정: 일회용계정 | undefined;

  await test.step('일회용 계정 가입', async () => {
    계정 = await 일회용계정만들기(request, admin);
    await verify('일회용 계정이 가입된다', 계정.계정번호 > 0, true, { blocker: true });
  });

  await test.step('POST /api/login 을 틀린 비밀번호로 호출', async () => {
    const 응답 = await 게임로그인(request, 계정?.아이디 ?? '', `${계정?.비밀번호 ?? ''}-wrong`);
    const 코드 = await verify('로그인 응답 코드가 401 로 반환된다', 응답.status(), expected.응답코드);
    const 본문 = await verify('로그인 응답 본문이 빈 값으로 반환된다', await 응답.text(), '');
    await verify('본문 없는 401 응답이 반환된다', 코드 && 본문, true);
  });
});
