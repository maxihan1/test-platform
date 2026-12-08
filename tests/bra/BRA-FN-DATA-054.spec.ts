import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA길드데이터, 계정캐릭터목록, 길드만들기, 길드멤버번호들, 길드목록, 길드지우기, 서버토큰받기, 없는번호, 저장데이터칸, 캐릭터만들기, 캐릭터저장, 캐릭터지우기 } from './helpers/gamedata.helper.js';
import { 새아이디 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-054',
  name: 'POST /api/deleteguild 로 그 길드 삭제 시 캐릭터 저장 데이터의 GuildId 가 지운 길드 번호로 반환된다',
  apiDoc: 2,
  precondition: ['저장 데이터 GuildId 가 "qa-" 길드인 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  const 계정번호 = 없는번호();
  let 길드 = -1;
  let 캐릭터 = -1;
  const 이름 = 새아이디();
  try {
    await test.step('게임 서버 토큰 발급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
    });

    await test.step('"qa-" 캐릭터 생성', async () => {
      캐릭터 = (await 캐릭터만들기(request, 토큰, 계정번호, 이름)).번호;
      await verify('"qa-" 캐릭터 번호가 응답에 반환된다', 캐릭터 > 0, true, { blocker: true });
    });

    await test.step('그 캐릭터를 멤버로 넣은 "qa-" 길드 생성', async () => {
      길드 = (await 길드만들기(request, 토큰, QA길드데이터(새아이디(), [캐릭터]))).번호;
      await verify('"qa-" 길드 번호가 응답에 반환된다', 길드 > 0, true, { blocker: true });
    });

    await test.step('캐릭터 저장 데이터의 GuildId 를 그 길드로 저장', async () => {
      const 저장데이터 = JSON.stringify({ CharacterSaveData: { CharacterId: 캐릭터, CharacterName: 이름, CharacterLevel: 1 }, Showcase: { GuildId: 길드 } });
      const 응답 = await 캐릭터저장(request, 토큰, 캐릭터, 이름, 저장데이터);
      await verify('캐릭터 저장 응답 코드가 200 으로 반환된다', 응답.status(), 200, { blocker: true });
      const 멤버 = 길드멤버번호들((await 길드목록(request, 토큰)).find((g) => Number(g.id) === 길드)?.saveData);
      await verify('길드 MemberList 에 그 캐릭터 번호가 조회된다', 멤버.includes(캐릭터), true, { blocker: true });
      const 줄 = (await 계정캐릭터목록(request, 토큰, 계정번호)).find((c) => Number(c.id) === 캐릭터);
      await verify('캐릭터 저장 데이터의 GuildId 가 "qa-" 길드 번호로 조회된다', Number(저장데이터칸(줄?.saveData, 'Showcase', 'GuildId') ?? -1) === 길드, true, { blocker: true });
    });

    await test.step('POST /api/deleteguild 로 그 길드 삭제', async () => {
      const 지운길드 = 길드;
      const 응답 = await 길드지우기(request, 토큰, 지운길드);
      await verify('길드 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      if (응답?.status() === 200) 길드 = -1;
      const 줄 = (await 계정캐릭터목록(request, 토큰, 계정번호)).find((c) => Number(c.id) === 캐릭터);
      await verify('캐릭터 저장 데이터의 GuildId 가 지운 길드 번호로 반환된다', Number(저장데이터칸(줄?.saveData, 'Showcase', 'GuildId') ?? -1), 지운길드);
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 캐릭터);
    await 길드지우기(request, 토큰, 길드);
  }
});
