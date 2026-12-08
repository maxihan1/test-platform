import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기, 계정캐릭터찾기 } from './helpers/api.helper.js';
import { 모든캐릭터목록, 서버토큰받기, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디, 일회용계정만들기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-029',
  name: 'POST /api/getallplayercharacters 호출 시 일회용 계정 캐릭터와 일반 회원 캐릭터가 함께 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정의 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
    p1Id: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, admin, params }) => {
  let 토큰 = '';
  let 계정번호 = -1;
  let 회원계정번호 = -1;
  let 캐릭터 = -1;
  try {
    await test.step('일회용 계정 가입', async () => {
      계정번호 = (await 일회용계정만들기(request, admin)).계정번호;
    });

    await test.step('일회용 계정 번호와 게임 서버 토큰 발급 확인', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      회원계정번호 = await 계정번호찾기(admin, params.p1Id ?? '');
      await verify('일회용 계정 번호가 조회된다', 계정번호 > 0, true, { blocker: true });
      await verify('일반 회원 계정 번호가 조회된다', 회원계정번호 > 0, true, { blocker: true });
      const 회원캐릭터 = (await 계정캐릭터찾기(admin, params.p1Id ?? '')).번호;
      await verify('일반 회원 계정의 캐릭터 번호가 조회된다', 회원캐릭터 > 0, true, { blocker: true });
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('일회용 계정에 캐릭터 생성', async () => {
      캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 새아이디())).번호;
      await verify('캐릭터 번호가 응답에 반환된다', 캐릭터 > 0, true, { blocker: true });
    });

    await test.step('POST /api/getallplayercharacters 호출', async () => {
      const 목록 = await 모든캐릭터목록(request, 토큰);
      const 일회용 = await verify('일회용 계정 캐릭터가 반환된다', 목록.some((c) => Number(c.id) === 캐릭터), true);
      const 회원 = await verify('일반 회원 캐릭터가 반환된다', 목록.some((c) => Number(c.accountId) === 회원계정번호), true);
      await verify('일회용 계정 캐릭터와 일반 회원 캐릭터가 함께 반환된다', 일회용 && 회원, true);
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
