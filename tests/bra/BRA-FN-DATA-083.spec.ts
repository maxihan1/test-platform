import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA우편저장데이터, QA캐릭터준비, 서버토큰받기, 우편만들기, 우편지우기, 캐릭터우편목록, 캐릭터지우기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-083',
  name: 'POST /api/getmailmessages 를 그 캐릭터 번호로 호출 시 그 캐릭터의 우편 2통만 반환된다',
  apiDoc: 2,
  precondition: ['우편 2통을 받은 "qa-" 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ request, params }) => {
  let 토큰 = '';
  let 캐릭터 = -1;
  const 우편들: number[] = [];
  try {
    await test.step('"qa-" 캐릭터 생성', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      캐릭터 = (await QA캐릭터준비(request, 토큰)).캐릭터;
    });

    await test.step('그 캐릭터에게 우편 2통 생성', async () => {
      우편들.push((await 우편만들기(request, 토큰, 캐릭터, QA우편저장데이터())).번호);
      우편들.push((await 우편만들기(request, 토큰, 캐릭터, QA우편저장데이터())).번호);
    });

    await test.step('"qa-" 캐릭터와 보낸 우편 2통 확인', async () => {
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
      await verify('"qa-" 캐릭터 번호가 조회된다', 캐릭터 > 0, true, { blocker: true });
      await verify('보낸 우편 2통의 번호가 조회된다', 우편들.filter((n) => n > 0).length, 2, { blocker: true });
    });

    await test.step('POST /api/getmailmessages 를 그 캐릭터 번호로 호출', async () => {
      const 받은번호 = (await 캐릭터우편목록(request, 토큰, 캐릭터)).map((m) => Number(m.id)).sort((a, b) => a - b).join(', ');
      const 보낸번호 = [...우편들].sort((a, b) => a - b).join(', ');
      await verify('그 캐릭터의 우편 2통만 반환된다', 받은번호, 보낸번호);
    });
  } finally {
    for (const 번호 of 우편들) await 우편지우기(request, 토큰, 번호);
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
