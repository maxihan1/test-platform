import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기 } from './helpers/api.helper.js';
import { 서버로그인 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-043',
  name: 'POST /api/serverlogin 을 맞는 공유 비밀로 호출 시 토큰과 accountId 0 이 든 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['게임 서버 공유 비밀 보유'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    계정번호: z.number().describe('응답의 accountId').default(0),
  }),
});

test(spec, async ({ request, params, expected }) => {
  await test.step('게임 서버 공유 비밀 준비', async () => {
    await verify('게임 서버 공유 비밀이 주어진다', (params.serverPassword ?? '') !== '', true, { blocker: true });
  });

  await test.step('POST /api/serverlogin 을 맞는 공유 비밀로 호출', async () => {
    const 응답 = await 서버로그인(request, params.serverPassword ?? '');
    const 값 = await 본문읽기(응답);
    const 코드 = await verify('서버 로그인 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    const 계정 = await verify('accountId 가 0 으로 반환된다', Number(값.accountId ?? -1), expected.계정번호);
    const 토큰 = await verify('token 이 빈 글이 아닌 값으로 반환된다', String(값.token ?? '') !== '', true);
    await verify('토큰과 accountId 0 이 든 200 응답이 반환된다', 코드 && 계정 && 토큰, true);
  });
});
