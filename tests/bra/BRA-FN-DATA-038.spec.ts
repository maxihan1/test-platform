import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA캐릭터데이터, 계정캐릭터목록, 서버토큰받기, 없는번호, 캐릭터만들기, 캐릭터저장, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-038',
  name: 'POST /api/saveplayercharacter 로 둘째 캐릭터 이름을 첫째 이름으로 변경 시 두 캐릭터가 같은 이름으로 캐릭터 목록에 반환된다',
  apiDoc: 2,
  techniques: ['동등 분할'],
  precondition: ['이름이 다른 "qa-" 캐릭터 2명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  const 계정번호 = 없는번호();
  let 첫캐릭터 = -1;
  let 둘째캐릭터 = -1;
  const 첫이름 = 새아이디();
  const 둘째이름 = 새아이디();
  try {
    await test.step('게임 서버 토큰 발급 확인', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('이름이 다른 "qa-" 캐릭터 2명 생성', async () => {
      첫캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 첫이름)).번호;
      둘째캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 둘째이름)).번호;
      await verify('첫째 캐릭터 번호가 응답에 반환된다', 첫캐릭터 > 0, true, { blocker: true });
      await verify('둘째 캐릭터 번호가 응답에 반환된다', 둘째캐릭터 > 0, true, { blocker: true });
      await verify('두 캐릭터 이름이 서로 다르게 준비된다', 첫이름 !== 둘째이름, true, { blocker: true });
    });

    await test.step('POST /api/saveplayercharacter 로 둘째 캐릭터 이름을 첫째 이름으로 변경', async () => {
      await 캐릭터저장(request, 토큰, 둘째캐릭터, 첫이름, QA캐릭터데이터(첫이름));
      const 같은이름수 = (await 계정캐릭터목록(request, 토큰, 계정번호)).filter((c) => [첫캐릭터, 둘째캐릭터].includes(Number(c.id)) && c.name === 첫이름).length;
      await verify('두 캐릭터가 같은 이름으로 캐릭터 목록에 반환된다', 같은이름수, 2);
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 둘째캐릭터);
    await 캐릭터지우기(request, 토큰, 첫캐릭터);
  }
});
