import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정캐릭터목록, 모든캐릭터목록, 서버토큰받기, 캐릭터만들기, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 일회용계정만들기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-032',
  name: 'POST /api/createplayercharacter 를 빈 이름으로 호출 시 빈 이름 캐릭터가 그 계정의 캐릭터 목록에 반환된다',
  apiDoc: 2,
  precondition: ['일회용 계정 가입 상태'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, admin, params }) => {
  let 토큰 = '';
  let 계정번호 = -1;
  let 캐릭터 = -1;
  try {
    await test.step('일회용 계정 가입', async () => {
      계정번호 = (await 일회용계정만들기(request, admin)).계정번호;
    });

    await test.step('일회용 계정 번호와 게임 서버 토큰 발급 확인', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('일회용 계정 번호가 조회된다', 계정번호 > 0, true, { blocker: true });
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('앞 실행이 남긴 빈 이름 캐릭터 삭제', async () => {
      for (const 줄 of (await 모든캐릭터목록(request, 토큰)).filter((c) => c.name === '')) {
        await 캐릭터지우기(request, 토큰, Number(줄.id));
      }
      const 남음 = (await 모든캐릭터목록(request, 토큰)).filter((c) => c.name === '').length;
      await verify('빈 이름 캐릭터가 모든 캐릭터 목록에 0명 표시된다', 남음, 0, { blocker: true });
    });

    await test.step('POST /api/createplayercharacter 를 빈 이름으로 호출', async () => {
      캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, '')).번호;
      const 줄 = (await 계정캐릭터목록(request, 토큰, 계정번호)).find((c) => Number(c.id) === 캐릭터);
      await verify('빈 이름 캐릭터가 그 계정의 캐릭터 목록에 반환된다', 줄?.name, '');
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
