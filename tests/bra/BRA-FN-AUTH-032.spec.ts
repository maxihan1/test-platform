import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 게임로그인 } from './helpers/api.helper.js';
import { 일회용계정만들기, type 일회용계정 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-032',
  name: '틀린 비밀번호로 여러 번 실패한 일회용 계정으로 POST /api/login 호출 시 응답 코드가 200 으로 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 가입 상태', '틀린 비밀번호로 5번 로그인 실패 상태'],
  params: z.object({
    틀릴횟수: z.number().int().describe('틀린 비밀번호 로그인 횟수').default(5),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, admin, params, expected }) => {
  let 계정: 일회용계정 | undefined;

  await test.step('일회용 계정 가입', async () => {
    계정 = await 일회용계정만들기(request, admin);
    await verify('일회용 계정이 가입된다', 계정.계정번호 > 0, true, { blocker: true });
  });

  await test.step('틀린 비밀번호로 로그인 실패 반복', async () => {
    let 실패수 = 0;
    for (let 회 = 0; 회 < params.틀릴횟수; 회 += 1) {
      const 응답 = await 게임로그인(request, 계정?.아이디 ?? '', `${계정?.비밀번호 ?? ''}-wrong`);
      if (응답.status() === 401) 실패수 += 1;
    }
    await verify('틀린 비밀번호 로그인 실패가 1번 이상 쌓인다', 실패수 >= 1, true, { blocker: true });
    await verify('틀린 비밀번호 로그인이 모두 401 로 반환된다', 실패수 === params.틀릴횟수, true, { blocker: true });
  });

  await test.step('POST /api/login 을 맞는 비밀번호로 호출', async () => {
    const 응답 = await 게임로그인(request, 계정?.아이디 ?? '', 계정?.비밀번호 ?? '');
    await verify('응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
  });
});
