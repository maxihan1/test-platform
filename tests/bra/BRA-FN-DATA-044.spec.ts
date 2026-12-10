import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기 } from './helpers/api.helper.js';
import { 데이터호출, 서버토큰받기 } from './helpers/gamedata.helper.js';
import { 일회용계정만들기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-044',
  name: 'POST /api/getplayercharacters 를 그 계정 번호로 호출 시 playerCharacters 가 빈 배열인 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['캐릭터가 없는 일회용 계정'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, admin, params, expected }) => {
  let 토큰 = '';
  let 계정번호 = -1;

  await test.step('캐릭터가 없는 일회용 계정 가입', async () => {
    계정번호 = (await 일회용계정만들기(request, admin)).계정번호;
  });

  await test.step('일회용 계정 번호와 게임 서버 토큰 발급 확인', async () => {
    토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
    await verify('일회용 계정 번호가 조회된다', 계정번호 > 0, true, { blocker: true });
    await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
  });

  await test.step('POST /api/getplayercharacters 를 그 계정 번호로 호출', async () => {
    const 응답 = await 데이터호출(request, 토큰, '/api/getplayercharacters', { AccountId: 계정번호 });
    const 코드 = await verify('캐릭터 목록 조회 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
    const 목록 = (await 본문읽기(응답)).playerCharacters;
    const 빈배열 = await verify('playerCharacters 가 빈 배열로 반환된다', JSON.stringify(목록), '[]');
    await verify('playerCharacters 가 빈 배열인 200 응답이 반환된다', 코드 && 빈배열, true);
  });
});
