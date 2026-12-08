import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { QA지급본문, 계정캐릭터찾기, 본문읽기, 지급건찾기, 지급하기, 지급회수 } from './helpers/api.helper.js';
import { 데이터호출, 서버토큰받기, 우편조회, 우편지우기, 저장데이터풀기 } from './helpers/gamedata.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-DATA-094',
  name: 'POST /api/savemailmessage 로 그 지급 우편을 첨부 없이 저장 시 지급 기록의 우편 상태가 "TAKEN" 으로 반환된다',
  apiDoc: 2,
  precondition: ['두 번째 플레이어 캐릭터에 체력 물약 1개 지급 상태'],
  params: z.object({
    serverPassword: z.string().describe('게임 서버 공유 비밀').optional().meta({ secret: true, account: '게임 서버' }),
    p2Id: z.string().describe('두 번째 플레이어 아이디 — 지급은 이 계정의 첫 캐릭터가 받는다').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: z.object({
    응답코드: z.number().describe('응답 코드').default(200),
    우편상태: z.string().describe('지급 기록의 우편 상태').default('TAKEN'),
  }),
});

test(spec, async ({ request, admin, params, expected }) => {
  let 토큰 = '';
  let 캐릭터 = -1;
  let 지급번호 = -1;
  let 우편 = -1;
  try {
    await test.step('두 번째 플레이어 캐릭터에 체력 물약 1개 지급', async () => {
      토큰 = (await 서버토큰받기(request, params.serverPassword ?? '')).토큰;
      캐릭터 = (await 계정캐릭터찾기(admin, params.p2Id ?? '')).번호;
      if (캐릭터 > 0) 지급번호 = Number((await 본문읽기(await 지급하기(admin, QA지급본문(캐릭터)))).id ?? -1);
      const 건 = await 지급건찾기(admin, 지급번호);
      우편 = Number(건?.mails.find((m) => m.playerCharacterId === 캐릭터)?.mailMessageId ?? 건?.mails[0]?.mailMessageId ?? -1);
    });

    await test.step('지급 번호와 지급 우편 번호 확인', async () => {
      await verify('게임 서버 토큰이 발급된다', 토큰 !== '', true, { blocker: true });
      await verify('받는 캐릭터 번호가 조회된다', 캐릭터 > 0, true, { blocker: true });
      await verify('지급 번호가 응답에 반환된다', 지급번호 > 0, true, { blocker: true });
      await verify('지급 우편 번호가 지급 기록에 조회된다', 우편 > 0, true, { blocker: true });
    });

    await test.step('POST /api/savemailmessage 로 그 지급 우편을 첨부 없이 저장', async () => {
      const 조회 = await 우편조회(request, 토큰, 우편);
      const 바꾼데이터 = JSON.stringify({ ...저장데이터풀기(String(조회.값.saveData ?? '')), AttachmentSlots: [] });
      const 응답 = await 데이터호출(request, 토큰, '/api/savemailmessage', { Id: 우편, SaveData: 바꾼데이터 });
      await verify('우편 저장 응답 코드가 200 으로 반환된다', 응답.status(), expected.응답코드);
      const 건 = await 지급건찾기(admin, 지급번호);
      const 상태 = 건?.mails.find((m) => m.mailMessageId === 우편)?.status ?? '';
      await verify('지급 기록의 우편 상태가 "TAKEN" 으로 반환된다', 상태, expected.우편상태);
    });
  } finally {
    await 우편지우기(request, 토큰, 우편);
    await 지급회수(admin, 지급번호);
  }
});
