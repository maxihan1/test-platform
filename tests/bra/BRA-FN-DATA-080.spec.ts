import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA우편저장데이터, QA캐릭터준비, 서버토큰받기, 우편만들기, 우편조회, 우편지우기, 캐릭터지우기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-080',
  name: 'POST /api/createmailmessage 로 그 캐릭터에게 우편 생성 시 우편 번호가 든 200 응답이 반환된다',
  apiDoc: 2,
  precondition: ['"qa-" 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    없는우편본문: z.string().describe('삭제한 우편 조회 응답 본문').default('Mail message not found.'),
  }),
});

test(spec, async ({ request, params, expected }) => {
  let 토큰 = '';
  let 캐릭터 = -1;
  let 우편 = -1;
  const 저장데이터 = QA우편저장데이터();
  try {
    await test.step('"qa-" 캐릭터 생성', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      캐릭터 = (await QA캐릭터준비(request, 토큰)).캐릭터;
    });

    await test.step('게임 서버 토큰과 "qa-" 캐릭터 확인', async () => {
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
      await verify('"qa-" 캐릭터 번호가 조회된다', 캐릭터 > 0, true, { blocker: true });
    });

    await test.step('POST /api/createmailmessage 로 그 캐릭터에게 우편 생성', async () => {
      const 결과 = await 우편만들기(request, 토큰, 캐릭터, 저장데이터);
      우편 = 결과.번호;
      const 코드 = await verify('우편 만들기 응답 코드가 200 으로 반환된다', 결과.상태, expected.응답코드);
      const 번호 = await verify('우편 번호가 응답에 반환된다', 우편 > 0, true);
      await verify('우편 번호가 든 200 응답이 반환된다', 코드 && 번호, true);
    });

    await test.step('POST /api/getmailmessage 로 그 우편 조회', async () => {
      const 조회 = await 우편조회(request, 토큰, 우편);
      await verify('만든 우편이 보낸 저장 데이터로 우편 조회에 반환된다', String(조회.값.saveData ?? ''), 저장데이터);
    });

    await test.step('POST /api/deletemailmessage 로 그 우편 삭제', async () => {
      const 지운우편 = 우편;
      const 응답 = await 우편지우기(request, 토큰, 지운우편);
      if (응답?.status() === 200) 우편 = -1;
      await verify('우편 삭제 응답 코드가 200 으로 반환된다', 응답?.status(), 200);
      const 다시 = await 우편조회(request, 토큰, 지운우편);
      const 코드 = await verify('삭제한 우편 조회 응답 코드가 400 으로 반환된다', 다시.상태, 400);
      const 본문 = await verify('삭제한 우편 조회 응답 본문이 "Mail message not found." 로 반환된다', 다시.글, expected.없는우편본문);
      await verify('삭제한 우편이 "Mail message not found." 본문의 400 응답으로 반환된다', 코드 && 본문, true);
    });
  } finally {
    await 우편지우기(request, 토큰, 우편);
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
