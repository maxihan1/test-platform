import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글자 } from './helpers/api.helper.js';
import { QA우편저장데이터, QA캐릭터준비, 서버토큰받기, 우편만들기, 우편조회, 우편지우기, 저장데이터풀기, 캐릭터지우기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-093',
  name: 'POST /api/createmailmessage 를 500자 제목의 저장 데이터로 호출 시 500자 제목의 저장 데이터가 우편 조회에 반환된다',
  apiDoc: 2,
  precondition: ['"qa-" 캐릭터 1명'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    제목길이: z.number().describe('제목 글자 수').default(500),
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

    await test.step('게임 서버 토큰과 "qa-" 캐릭터 확인', async () => {
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
      await verify('"qa-" 캐릭터 번호가 조회된다', 캐릭터 > 0, true, { blocker: true });
    });

    await test.step('POST /api/createmailmessage 를 500자 제목의 저장 데이터로 호출', async () => {
      const 머리 = '[QA] ';
      const 보낸제목 = 머리 + 글자(500 - 머리.length);
      const 결과 = await 우편만들기(request, 토큰, 캐릭터, QA우편저장데이터({ Subject: 보낸제목 }));
      우편 = 결과.번호;
      await verify('우편 만들기 응답 코드가 200 으로 반환된다', 결과.상태, expected.응답코드);
      const 조회 = await 우편조회(request, 토큰, 우편);
      const 제목 = String(저장데이터풀기(String(조회.값.saveData ?? '')).Subject ?? '');
      const 같음 = await verify('보낸 제목이 우편 조회에 반환된다', 제목, 보낸제목);
      const 길이 = await verify('조회한 제목이 500자로 반환된다', 제목.length, expected.제목길이);
      await verify('500자 제목의 저장 데이터가 우편 조회에 반환된다', 같음 && 길이, true);
    });
  } finally {
    await 우편지우기(request, 토큰, 우편);
    await 캐릭터지우기(request, 토큰, 캐릭터);
  }
});
