import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA우편저장데이터, QA캐릭터준비, 서버토큰받기, 우편만들기, 우편지우기, 캐릭터우편목록, 캐릭터지우기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-082',
  name: 'POST /api/deletemailmessage 로 그 우편 삭제 시 그 우편이 캐릭터 우편 목록에 반환되지 않는다',
  apiDoc: 2,
  precondition: ['"qa-" 캐릭터에게 보낸 우편 1통'],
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
  let 우편 = -1;
  try {
    await test.step('"qa-" 캐릭터 생성', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      캐릭터 = (await QA캐릭터준비(request, 토큰)).캐릭터;
    });

    await test.step('그 캐릭터에게 우편 1통 생성', async () => {
      우편 = (await 우편만들기(request, 토큰, 캐릭터, QA우편저장데이터())).번호;
    });

    await test.step('"qa-" 캐릭터와 보낸 우편 확인', async () => {
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
      await verify('"qa-" 캐릭터 번호가 조회된다', 캐릭터 > 0, true, { blocker: true });
      const 있음 = (await 캐릭터우편목록(request, 토큰, 캐릭터)).some((m) => Number(m.id) === 우편);
      await verify('보낸 우편이 캐릭터 우편 목록에 반환된다', 있음, true, { blocker: true });
    });

    await test.step('POST /api/deletemailmessage 로 그 우편 삭제', async () => {
      const 지운우편 = 우편;
      const 응답 = await 우편지우기(request, 토큰, 지운우편);
      if (응답?.status() === 200) 우편 = -1;
      await verify('우편 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), expected.응답코드);
      const 남음 = (await 캐릭터우편목록(request, 토큰, 캐릭터)).some((m) => Number(m.id) === 지운우편);
      await verify('그 우편이 캐릭터 우편 목록에 반환되지 않는다', 남음, false);
    });
  } finally {
    await 우편지우기(request, 토큰, 우편);
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
