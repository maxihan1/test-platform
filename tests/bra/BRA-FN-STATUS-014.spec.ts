import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/api.helper.js';
import { 서버토큰받기, 없는번호, 제한상태조회 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-STATUS-014',
  name: 'POST /api/getaccountrestrictions 를 없는 계정 번호로 호출 시 일반 회원 계정과 같은 suspended · chatMuted · maintenanceBlocked 값의 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['제재 없는 일반 회원 계정'],
  params: z.object({
    p1Id: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, admin, params }) => {
  let 토큰 = '';
  let 회원: Record<string, unknown> = {};

  await test.step('게임 서버 토큰 발급', async () => {
    토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
    await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
  });

  await test.step('일반 회원 계정의 제한 상태 조회', async () => {
    const 계정번호 = await 계정번호찾기(admin, params.p1Id ?? '');
    await verify('일반 회원 계정 번호가 조회된다', 계정번호 > 0, true, { blocker: true });
    const 제한 = await 제한상태조회(request, 토큰, 계정번호);
    회원 = 제한.값;
    await verify('일반 회원 계정의 제한 상태 응답 코드가 200 으로 반환된다', 제한.상태, 200, { blocker: true });
    await verify('일반 회원 계정의 suspended 가 false 로 반환된다', 회원.suspended, false, { blocker: true });
    await verify('일반 회원 계정의 chatMuted 가 false 로 반환된다', 회원.chatMuted, false, { blocker: true });
    await verify('일반 회원 계정의 maintenanceBlocked 가 참 · 거짓 값으로 반환된다', typeof 회원.maintenanceBlocked, 'boolean', { blocker: true });
  });

  await test.step('POST /api/getaccountrestrictions 를 없는 계정 번호로 호출', async () => {
    const 없는계정 = await 제한상태조회(request, 토큰, 없는번호());
    const 코드 = await verify('없는 계정 번호의 응답 코드가 200 으로 반환된다', 없는계정.상태, 200);
    const 정지 = await verify('suspended 가 일반 회원 계정과 같은 값으로 반환된다', 없는계정.값.suspended, 회원.suspended);
    const 채팅 = await verify('chatMuted 가 일반 회원 계정과 같은 값으로 반환된다', 없는계정.값.chatMuted, 회원.chatMuted);
    const 점검 = await verify('maintenanceBlocked 가 일반 회원 계정과 같은 값으로 반환된다', 없는계정.값.maintenanceBlocked, 회원.maintenanceBlocked);
    await verify('일반 회원 계정과 같은 suspended · chatMuted · maintenanceBlocked 값의 200 응답이 반환된다', 코드 && 정지 && 채팅 && 점검, true);
  });
});
