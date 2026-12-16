import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 제재걸기, 제재모두풀기 } from './helpers/api.helper.js';
import { 서버토큰받기, 제한상태조회 } from './helpers/gamedata.helper.js';
import { 일회용계정만들기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-STATUS-013',
  name: 'POST /api/getaccountrestrictions 를 그 계정 번호로 호출 시 suspended 가 true 로 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 정지 상태'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, admin, params }) => {
  let 토큰 = '';
  let 계정번호 = -1;
  try {
    await test.step('일회용 계정 가입 후 정지 제재 걸기', async () => {
      계정번호 = (await 일회용계정만들기(request, admin)).계정번호;
      await verify('일회용 계정 번호가 조회된다', 계정번호 > 0, true, { blocker: true });
      const 제재 = await 제재걸기(admin, 계정번호, { type: 'SUSPEND', reason: '[QA] 제한 상태 확인' });
      await verify('일회용 계정에 정지 제재가 걸린다', 제재.status(), 200, { blocker: true });
    });

    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('POST /api/getaccountrestrictions 를 그 계정 번호로 호출', async () => {
      const 제한 = await 제한상태조회(request, 토큰, 계정번호);
      await verify('제한 상태 응답 코드가 200 으로 반환된다', 제한.상태, 200);
      await verify('chatMuted 가 참 · 거짓 값으로 반환된다', typeof 제한.값.chatMuted, 'boolean');
      await verify('maintenanceBlocked 가 참 · 거짓 값으로 반환된다', typeof 제한.값.maintenanceBlocked, 'boolean');
      await verify('suspended 가 true 로 반환된다', 제한.값.suspended, true);
    });
  } finally {
    await 제재모두풀기(admin, 계정번호);
  }
});
