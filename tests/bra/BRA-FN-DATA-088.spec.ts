import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 본문읽기 } from './helpers/api.helper.js';
import { QA캐릭터준비, 데이터호출, 서버토큰받기, 캐릭터지우기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-088',
  name: 'POST /api/getmailmessages 를 그 캐릭터 번호로 호출 시 mailMessages 가 빈 배열인 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['우편이 없는 "qa-" 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';
  let 캐릭터 = -1;
  try {
    await test.step('"qa-" 캐릭터 생성', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      캐릭터 = (await QA캐릭터준비(request, 토큰)).캐릭터;
    });

    await test.step('게임 서버 토큰과 "qa-" 캐릭터 확인', async () => {
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
      await verify('"qa-" 캐릭터 번호가 조회된다', 캐릭터 > 0, true, { blocker: true });
    });

    await test.step('POST /api/getmailmessages 를 그 캐릭터 번호로 호출', async () => {
      const 응답 = await 데이터호출(request, 토큰, '/api/getmailmessages', { PlayerCharacterId: 캐릭터 });
      const 코드 = await verify('우편 목록 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 목록 = JSON.stringify((await 본문읽기(응답)).mailMessages ?? null);
      const 빈배열 = await verify('mailMessages 가 빈 배열로 반환된다', 목록, '[]');
      await verify('mailMessages 가 빈 배열인 200 응답이 반환된다', 코드 && 빈배열, true);
    });
  } finally {
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
