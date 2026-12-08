import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/api.helper.js';
import { 데이터호출, 서버토큰받기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-AUTH-041',
  name: 'POST /api/getaccountrestrictions 를 게임 서버 토큰으로 호출 시 응답 코드가 200 으로 반환된다',
  apiDoc: 2,
  precondition: ['게임 서버 토큰 발급 상태'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
    p1Id: z.string().describe('일반 회원 아이디 — 이 계정의 제한 상태를 조회한다').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, admin, params, expected }) => {
  let 토큰 = '';
  let 계정번호 = -1;

  await test.step('게임 서버 토큰 발급 후 일반 회원 계정 번호 조회', async () => {
    토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
    계정번호 = await 계정번호찾기(admin, params.p1Id ?? '');
    await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    await verify('일반 회원 계정 번호가 조회된다', 계정번호 > 0, true, { blocker: true });
  });

  await test.step('POST /api/getaccountrestrictions 를 게임 서버 토큰으로 호출', async () => {
    const 응답 = await 데이터호출(request, 토큰, '/api/getaccountrestrictions', { AccountId: 계정번호 });
    await verify('응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
  });
});
